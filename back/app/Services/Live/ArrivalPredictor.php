<?php

namespace App\Services\Live;

use App\Models\LineDirection;
use App\Models\Stop;
use App\Models\StopPassage;
use App\Models\Trip;
use App\Services\Transit\RouteSearchService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Prochains passages estimés à un arrêt, d'après les passages relevés pendant les voyages partagés.
 *
 * Pour chaque sens qui passe à l'arrêt, on prend les heures de passage des semaines passées, le même type de jour
 * (semaine, samedi, dimanche), et on regroupe celles qui tombent à quelques minutes d'écart : chaque groupe est
 * un passage habituel.
 *
 * Quand un bus en direct n'a pas encore passé l'arrêt, son arrivée est calculée d'après sa position : la distance
 * qui reste, parcourue au rythme habituel de chaque tronçon (temps relevés entre deux arrêts), ou à une vitesse
 * moyenne de bus en ville pour les tronçons pas encore relevés.
 */
class ArrivalPredictor
{
    /** Passages pris en compte : les dernières semaines */
    private const HISTORY_DAYS = 56;

    /** On annonce les passages habituels de cette fenêtre */
    private const WINDOW_MINUTES = 180;

    /** Deux passages à moins de ça, des jours différents, sont le même passage habituel */
    private const SAME_SLOT_MINUTES = 6;

    /** Passages annoncés par sens */
    private const PER_DIRECTION = 3;

    /** Bus en direct annoncés par sens */
    private const LIVE_PER_DIRECTION = 2;

    /** Vitesse d'un bus en ville, arrêts compris (≈ 14 km/h), pour un tronçon sans temps relevé */
    private const DEFAULT_SPEED_MS = 4.0;

    /** Au-delà, un temps entre deux arrêts est une erreur de relevé (bus garé, voyage oublié) */
    private const MAX_SEGMENT_SECONDS = 1800;

    /** En deçà de cette distance avant l'arrêt, le bus y est déjà */
    private const AT_STOP_M = 40;

    public function __construct(private RouteSearchService $search) {}

    /**
     * Sens qui passent près d'une position, avec leurs prochains passages estimés.
     * Avec un sens donné : son arrêt le plus proche seulement.
     *
     * @return list<array>
     */
    public function near(float $lat, float $lng, ?int $directionId = null, ?Carbon $at = null): array
    {
        $at ??= now();
        $nearby = $this->search->nearbyStops($lat, $lng, $directionId ? 1500 : 500);
        if (! $nearby) {
            return [];
        }

        // Pour chaque sens, l'arrêt le plus proche de la position
        $stopsByDirection = [];
        foreach (DB::table('direction_stops')
            ->whereIn('stop_id', array_keys($nearby))
            ->when($directionId, fn ($q) => $q->where('line_direction_id', $directionId))
            ->get(['line_direction_id', 'stop_id', 'sequence']) as $row) {
            $current = $stopsByDirection[$row->line_direction_id] ?? null;
            if (! $current || $nearby[$row->stop_id] < $nearby[$current->stop_id]) {
                $stopsByDirection[$row->line_direction_id] = $row;
            }
        }
        if (! $stopsByDirection) {
            return [];
        }

        $live = $this->liveUpstream($stopsByDirection);
        $passages = StopPassage::query()
            ->whereIn('line_direction_id', array_keys($stopsByDirection))
            ->whereIn('stop_id', array_unique(array_map(fn ($row) => $row->stop_id, $stopsByDirection)))
            ->where('passed_at', '>=', $at->copy()->subDays(self::HISTORY_DAYS)->startOfDay())
            ->where('passed_at', '<', $at->copy()->startOfDay())
            ->get(['line_direction_id', 'stop_id', 'passed_at'])
            ->groupBy('line_direction_id');

        $results = [];
        foreach ($stopsByDirection as $id => $row) {
            $times = ($passages[$id] ?? collect())->where('stop_id', $row->stop_id);
            $next = $this->upcoming($times, $at);
            if (isset($live[$id])) {
                // Bus en direct d'abord, puis les passages habituels qui viennent après lui
                $buses = $this->liveArrivals($id, $row, $live[$id], $at);
                $after = $buses ? Carbon::parse(end($buses)['at'])->addMinutes(self::SAME_SLOT_MINUTES) : $at;
                $next = array_slice([
                    ...$buses,
                    ...array_filter($next, fn ($n) => Carbon::parse($n['at'])->gt($after)),
                ], 0, self::PER_DIRECTION);
            }
            if ($next) {
                $results[$id] = ['stop_id' => $row->stop_id, 'walk_m' => $nearby[$row->stop_id], 'next' => $next];
            }
        }

        return $this->present($results);
    }

    /**
     * Sens qui ont des passages relevés : on peut y estimer le prochain bus.
     *
     * @param  list<int>  $directionIds
     * @return array<int, true>
     */
    public function withHistory(array $directionIds): array
    {
        return StopPassage::query()
            ->whereIn('line_direction_id', $directionIds)
            ->where('passed_at', '>=', now()->subDays(self::HISTORY_DAYS)->startOfDay())
            ->where('passed_at', '<', now()->startOfDay())
            ->distinct()
            ->pluck('line_direction_id')
            ->mapWithKeys(fn ($id) => [(int) $id => true])
            ->all();
    }

    /**
     * Passages habituels à venir.
     *
     * @param  Collection<int, StopPassage>  $passages
     * @return list<array{at: string, in_minutes: int, days: int}>
     */
    private function upcoming(Collection $passages, Carbon $at): array
    {
        $dayType = $this->dayType($at);
        $sameDays = $passages->filter(fn ($p) => $this->dayType($p->passed_at) === $dayType);
        // Pas encore de relevé ce type de jour : les autres jours valent mieux que rien
        $pool = $sameDays->isNotEmpty() ? $sameDays : $passages;

        $nowMinute = $at->hour * 60 + $at->minute + $at->second / 60;
        $minutes = $pool
            ->map(fn ($p) => ['minute' => $p->passed_at->hour * 60 + $p->passed_at->minute + $p->passed_at->second / 60, 'day' => $p->passed_at->toDateString()])
            ->filter(fn ($m) => $m['minute'] >= $nowMinute && $m['minute'] <= $nowMinute + self::WINDOW_MINUTES)
            ->sortBy('minute')
            ->values();

        $slots = [];
        foreach ($minutes as $m) {
            $last = array_key_last($slots);
            if ($last !== null && $m['minute'] - end($slots[$last])['minute'] <= self::SAME_SLOT_MINUTES) {
                $slots[$last][] = $m;
            } else {
                $slots[] = [$m];
            }
        }

        return array_map(function (array $slot) use ($at, $nowMinute) {
            $values = array_column($slot, 'minute');
            sort($values);
            $median = $values[intdiv(count($values), 2)];

            return [
                'at' => $at->copy()->startOfDay()->addSeconds((int) round($median * 60))->toIso8601String(),
                'in_minutes' => (int) max(0, round($median - $nowMinute)),
                'days' => count(array_unique(array_column($slot, 'day'))),
                'live' => false,
            ];
        }, array_slice($slots, 0, self::PER_DIRECTION));
    }

    private function dayType(Carbon $date): string
    {
        return match ($date->dayOfWeekIso) {
            6 => 'samedi',
            7 => 'dimanche',
            default => 'semaine',
        };
    }

    /**
     * Voyages en direct qui n'ont pas encore passé l'arrêt, par sens.
     *
     * @param  array<int, object>  $stopsByDirection
     * @return array<int, list<Trip>>
     */
    private function liveUpstream(array $stopsByDirection): array
    {
        $live = [];
        foreach (Trip::query()
            ->whereIn('line_direction_id', array_keys($stopsByDirection))
            ->where('status', Trip::ACTIVE)
            ->where('last_point_at', '>=', now()->subSeconds(LiveBuses::FRESH_SECONDS))
            ->get(['id', 'line_direction_id', 'last_sequence', 'progress_m', 'last_point_at']) as $trip) {
            if ($trip->last_sequence === null || $trip->last_sequence < $stopsByDirection[$trip->line_direction_id]->sequence) {
                $live[$trip->line_direction_id][] = $trip;
            }
        }

        return $live;
    }

    /**
     * Arrivée à l'arrêt des bus en direct qui ne l'ont pas encore passé, la plus proche d'abord.
     *
     * @param  list<Trip>  $trips
     * @return list<array{at: string, in_minutes: int, days: int, live: true, stops_away: int}>
     */
    private function liveArrivals(int $directionId, object $row, array $trips, Carbon $at): array
    {
        $direction = LineDirection::query()->find($directionId);
        if (! $direction) {
            return [];
        }
        $route = RouteLine::forDirection($direction);
        $index = $row->sequence - 1; // l'avancement des arrêts est compté depuis le premier (0)
        if (! isset($route->cumulative[$index])) {
            return [];
        }
        $target = $route->cumulative[$index];
        $segments = $this->segmentSeconds($directionId, $at);

        $etas = [];
        foreach ($trips as $trip) {
            if ($trip->progress_m >= $target - self::AT_STOP_M) {
                continue;
            }
            // Le bus a roulé depuis sa dernière position
            $seconds = $this->travelSeconds($route, (float) $trip->progress_m, $index, $segments)
                - $trip->last_point_at->diffInSeconds($at, true);
            $etas[] = ['seconds' => max(0, $seconds), 'stops_away' => max(1, $row->sequence - ($trip->last_sequence ?? 0))];
        }
        usort($etas, fn ($a, $b) => $a['seconds'] <=> $b['seconds']);

        $arrivals = [];
        foreach ($etas as $eta) {
            // Deux voyageurs dans le même bus : une seule arrivée
            $last = end($arrivals);
            if ($last && $eta['seconds'] - $last['_seconds'] < 60) {
                continue;
            }
            $arrivals[] = [
                'at' => $at->copy()->addSeconds((int) round($eta['seconds']))->toIso8601String(),
                'in_minutes' => (int) round($eta['seconds'] / 60),
                'days' => 0,
                'live' => true,
                'stops_away' => $eta['stops_away'],
                '_seconds' => $eta['seconds'],
            ];
        }

        return array_map(function (array $arrival) {
            unset($arrival['_seconds']);

            return $arrival;
        }, array_slice($arrivals, 0, self::LIVE_PER_DIRECTION));
    }

    /**
     * Temps pour aller d'un avancement jusqu'à un arrêt, tronçon par tronçon.
     *
     * @param  array<int, float>  $segments  temps habituel du tronçon qui part de chaque arrêt (par numéro d'arrêt)
     */
    private function travelSeconds(RouteLine $route, float $progress, int $index, array $segments): float
    {
        $target = $route->cumulative[$index];
        $seconds = 0.0;
        for ($i = 0; $i < $index; $i++) {
            $from = $route->cumulative[$i];
            $to = $route->cumulative[$i + 1];
            $length = $to - $from;
            $covered = min($to, $target) - max($from, $progress);
            if ($length <= 0 || $covered <= 0) {
                continue;
            }
            $segment = $segments[$i + 1] ?? $length / self::DEFAULT_SPEED_MS;
            $seconds += $segment * $covered / $length;
        }

        return $seconds;
    }

    /**
     * Temps habituel de chaque tronçon d'un sens (médiane des voyages des dernières semaines), par numéro de l'arrêt de départ.
     *
     * @return array<int, float>
     */
    private function segmentSeconds(int $directionId, Carbon $at): array
    {
        $durations = [];
        StopPassage::query()
            ->where('line_direction_id', $directionId)
            ->where('passed_at', '>=', $at->copy()->subDays(self::HISTORY_DAYS)->startOfDay())
            ->orderBy('trip_id')
            ->orderBy('sequence')
            ->get(['trip_id', 'sequence', 'passed_at'])
            ->groupBy('trip_id')
            ->each(function (Collection $passages) use (&$durations) {
                $bySequence = $passages->keyBy('sequence');
                foreach ($bySequence as $sequence => $passage) {
                    $next = $bySequence[$sequence + 1] ?? null;
                    $seconds = $next ? $passage->passed_at->diffInSeconds($next->passed_at, false) : null;
                    if ($seconds !== null && $seconds > 0 && $seconds <= self::MAX_SEGMENT_SECONDS) {
                        $durations[$sequence][] = $seconds;
                    }
                }
            });

        return array_map(function (array $values) {
            sort($values);

            return (float) $values[intdiv(count($values), 2)];
        }, $durations);
    }

    /**
     * @param  array<int, array>  $results  par sens
     * @return list<array>
     */
    private function present(array $results): array
    {
        if (! $results) {
            return [];
        }
        $directions = LineDirection::query()
            ->whereIn('id', array_keys($results))
            ->with('line:id,city_id,ref,name,slug,type', 'line.city:id,slug')
            ->get(['id', 'line_id', 'name', 'destination_label'])
            ->keyBy('id');
        $stops = Stop::query()->whereIn('id', array_column($results, 'stop_id'))->get(['id', 'name', 'slug'])->keyBy('id');

        $items = [];
        foreach ($results as $id => $result) {
            $direction = $directions[$id] ?? null;
            $stop = $stops[$result['stop_id']] ?? null;
            if (! $direction || ! $stop) {
                continue;
            }
            $items[] = [
                'line' => [...$direction->line->only(['id', 'ref', 'name', 'slug', 'type']), 'city' => $direction->line->city?->slug],
                'direction' => ['id' => $direction->id, 'name' => $direction->name, 'destination' => $direction->destination_label],
                'stop' => ['id' => $stop->id, 'name' => $stop->name, 'slug' => $stop->slug, 'walk_m' => $result['walk_m']],
                'next' => $result['next'],
            ];
        }
        usort($items, fn ($a, $b) => [$a['next'][0]['in_minutes'], $a['stop']['walk_m']] <=> [$b['next'][0]['in_minutes'], $b['stop']['walk_m']]);

        return $items;
    }
}
