import { ArrowRight } from "@phosphor-icons/react";
import { Link } from "@/lib/router-compat";
import type { Match, Scorer, StandingRow } from "@/app/lib/footballData";
import { FixtureList, StandingsTable, liveLabel } from "./LiveFootball";
import { SectionMarker } from "./SectionMarker";

export interface MatchdayLiveData {
  matchday: number | null;
  table: StandingRow[];
  results: Match[];
  upcoming: Match[];
  topScorer: Scorer | null;
}

/**
 * Live Premier League scoreboard for the homepage, styled as one more
 * section of the matchday page. It refreshes on its own, so the front page
 * stays current between articles.
 */
export function MatchdayLiveStrip({ data }: { data: MatchdayLiveData }) {
  const { matchday, table, results, upcoming, topScorer } = data;
  return (
    <section aria-label="Premier League scoreboard" className="mx-auto max-w-7xl px-4 pt-10 lg:px-6">
      <SectionMarker
        minute="Live"
        label={`Premier League${matchday ? ` · After matchday ${matchday}` : ""}`}
      />
      <div className="grid gap-10 border-t border-border pt-6 md:grid-cols-3 md:gap-8">
        {table.length > 0 && <StandingsTable rows={table} caption="Top five" />}

        {results.length > 0 && (
          <div>
            <h3 className={`${liveLabel} mb-3`}>Results</h3>
            <FixtureList matches={results} />
          </div>
        )}

        <div>
          {upcoming.length > 0 && (
            <>
              <h3 className={`${liveLabel} mb-3`}>Next up · UK time</h3>
              <FixtureList matches={upcoming} />
            </>
          )}
          {topScorer && (
            <p className="mt-4 text-sm text-muted-foreground">
              Golden Boot leader: <span className="text-foreground">{topScorer.player}</span> ({topScorer.team}),{" "}
              <span className="font-mono tabular-nums text-foreground">{topScorer.goals}</span> goals
            </p>
          )}
          <Link
            to="/premier-league"
            className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-primary hover:text-primary/80 transition-colors"
          >
            Full table and fixtures
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
