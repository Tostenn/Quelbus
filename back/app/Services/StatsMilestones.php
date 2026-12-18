<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

/**
 * Caps franchis par le site (1 000, 5 000, 10 000 visites…), avec leur date.
 *
 * Rien n'est enregistré : tout se recalcule depuis les compteurs par jour (`daily_stats`).
 * Un nouveau cap apparaît donc seul, au jour où il est franchi.
 */
class StatsMilestones
{
    public const COUNTERS = ['visits', 'searches'];

    /**
     * Caps franchis, du plus récent au plus ancien.
     *
     * @return list<array{date: string, counter: string, value: int}>
     */
    public static function reached(): array
    {
        $days = DB::table('daily_stats')->orderBy('date')->get(['date', ...self::COUNTERS]);

        return self::crossings($days->map(fn ($day) => (array) $day)->all());
    }

    /**
     * @param  iterable<array{date: string, visits: int, searches: int}>  $days  du plus ancien au plus récent
     * @return list<array{date: string, counter: string, value: int}>
     */
    public static function crossings(iterable $days): array
    {
        $totals = array_fill_keys(self::COUNTERS, 0);
        $reached = [];
        foreach ($days as $day) {
            foreach (self::COUNTERS as $counter) {
                $before = $totals[$counter];
                $totals[$counter] += (int) $day[$counter];
                // Plusieurs caps le même jour : seul le plus haut compte
                $value = self::highest($totals[$counter]);
                if ($value > self::highest($before)) {
                    $reached[] = ['date' => substr((string) $day['date'], 0, 10), 'counter' => $counter, 'value' => $value];
                }
            }
        }

        return array_reverse($reached);
    }

    /**
     * Premier cap au-dessus d'un total.
     */
    public static function next(int $total): int
    {
        foreach (self::steps() as $step) {
            if ($step > $total) {
                return $step;
            }
        }
    }

    /**
     * Plus haut cap atteint par un total, 0 s'il n'y en a pas.
     */
    private static function highest(int $total): int
    {
        $highest = 0;
        foreach (self::steps() as $step) {
            if ($step > $total) {
                return $highest;
            }
            $highest = $step;
        }
    }

    /**
     * 1 000, 5 000, 10 000, 25 000, 50 000, 100 000, 250 000… sans fin.
     *
     * @return \Generator<int>
     */
    private static function steps(): \Generator
    {
        yield 1000;
        yield 5000;
        for ($unit = 10000; ; $unit *= 10) {
            yield $unit;
            yield intdiv($unit * 5, 2);
            yield $unit * 5;
        }
    }
}
