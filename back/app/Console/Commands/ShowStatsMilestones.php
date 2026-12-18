<?php

namespace App\Console\Commands;

use App\Services\Stats;
use App\Services\StatsMilestones;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;

#[Signature('stats:milestones')]
#[Description('Affiche les caps de visites et de recherches franchis, avec leur date (les mêmes que sur la page /parcours)')]
class ShowStatsMilestones extends Command
{
    private const LABELS = ['visits' => 'visites', 'searches' => 'trajets recherchés'];

    public function handle(): int
    {
        $number = fn (int $value) => number_format($value, 0, ',', ' ');

        $this->table(['Date', 'Cap franchi'], array_map(fn (array $m) => [
            Carbon::parse($m['date'])->format('d/m/Y'),
            $number($m['value']).' '.self::LABELS[$m['counter']],
        ], StatsMilestones::reached()));

        foreach (Stats::totals() as $counter => $total) {
            $this->line(sprintf(
                'Aujourd\'hui : %s %s, prochain cap à %s.',
                $number($total),
                self::LABELS[$counter],
                $number(StatsMilestones::next($total)),
            ));
        }

        return self::SUCCESS;
    }
}
