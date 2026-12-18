<?php

namespace Tests\Feature;

use App\Services\StatsMilestones;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class StatsMilestonesTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_milestones_are_dated_from_the_daily_counters(): void
    {
        DB::table('daily_stats')->insert([
            ['date' => '2026-10-13', 'visits' => 5200, 'searches' => 400],
            ['date' => '2026-10-11', 'visits' => 900, 'searches' => 500],
            ['date' => '2026-10-12', 'visits' => 100, 'searches' => 99],
            ['date' => '2026-10-14', 'visits' => 50, 'searches' => 1],
        ]);

        $this->getJson('/api/stats/milestones')->assertOk()->assertExactJson(['data' => [
            ['date' => '2026-10-14', 'counter' => 'searches', 'value' => 1000],
            ['date' => '2026-10-13', 'counter' => 'visits', 'value' => 5000],
            ['date' => '2026-10-12', 'counter' => 'visits', 'value' => 1000],
        ]]);

        $this->artisan('stats:milestones')->expectsOutputToContain('prochain cap à 10 000')->assertSuccessful();
    }

    public function test_only_the_highest_milestone_of_a_day_is_kept(): void
    {
        $this->assertSame(
            [['date' => '2026-11-03', 'counter' => 'visits', 'value' => 25000]],
            StatsMilestones::crossings([['date' => '2026-11-03', 'visits' => 30000, 'searches' => 0]]),
        );
    }

    public function test_there_is_always_a_next_milestone(): void
    {
        $this->assertSame(1000, StatsMilestones::next(0));
        $this->assertSame(25000, StatsMilestones::next(17420));
        $this->assertSame(250000, StatsMilestones::next(100000));
        $this->assertSame(2500000, StatsMilestones::next(1000000));
    }

    public function test_no_milestone_at_the_start(): void
    {
        $this->getJson('/api/stats/milestones')->assertOk()->assertExactJson(['data' => []]);
    }
}
