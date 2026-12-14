import type { Match, Scorer, StandingRow } from "@/app/lib/footballData";

// Live football blocks shared by the homepage and the league pages. They use
// the site theme tokens so they sit naturally next to the editorial sections.

// Fixed time zone so the server and browser render identical text.
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Europe/London",
});
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
});

export const liveLabel =
  "font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground";

export function Crest({ src, size = 16 }: { src: string | null; size?: number }) {
  if (!src) return <span style={{ width: size, height: size }} className="inline-block shrink-0" />;
  return (
    // Crests are tiny files on football-data's CDN; next/image adds nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} loading="lazy" className="shrink-0 object-contain" />
  );
}

export function StandingsTable({ rows, caption }: { rows: StandingRow[]; caption?: string }) {
  return (
    <table className="w-full self-start text-sm">
      {caption && <caption className={`${liveLabel} mb-3 text-left`}>{caption}</caption>}
      <thead>
        <tr className="border-b border-border text-left font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
          <th className="w-7 pb-2 font-normal">#</th>
          <th className="pb-2 font-normal">Team</th>
          <th className="w-8 pb-2 text-right font-normal">P</th>
          <th className="w-10 pb-2 text-right font-normal">GD</th>
          <th className="w-10 pb-2 text-right font-normal">Pts</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border/60">
        {rows.map((row) => (
          <tr key={row.team}>
            <td className="py-2 font-mono text-xs text-muted-foreground">{row.position}</td>
            <td className="py-2">
              <span className="flex min-w-0 items-center gap-2 text-foreground">
                <Crest src={row.crest} size={14} />
                <span className="truncate">{row.team}</span>
              </span>
            </td>
            <td className="py-2 text-right font-mono text-xs tabular-nums text-muted-foreground">{row.played}</td>
            <td className="py-2 text-right font-mono text-xs tabular-nums text-muted-foreground">
              {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
            </td>
            <td className="py-2 text-right font-mono font-semibold tabular-nums text-foreground">{row.points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Scoreboard rows: home team, score (or UK kick-off time), away team. */
export function FixtureList({ matches }: { matches: Match[] }) {
  return (
    <ul className="divide-y divide-border/60">
      {matches.map((match) => {
        const date = new Date(match.utcDate);
        const finished = match.status === "FINISHED";
        return (
          <li key={match.id} className="py-2">
            <p className="mb-1 font-mono text-[11px] text-muted-foreground">{dayFormat.format(date)}</p>
            <div className="grid grid-cols-[1fr_3.5rem_1fr] items-center gap-2 text-sm text-foreground">
              <span className="flex min-w-0 items-center justify-end gap-2 text-right">
                <span className="truncate">{match.homeTeam}</span>
                <Crest src={match.homeCrest} size={14} />
              </span>
              <span
                className={`text-center font-mono tabular-nums ${finished ? "font-semibold" : "text-xs text-muted-foreground"}`}
              >
                {finished ? `${match.homeScore}–${match.awayScore}` : timeFormat.format(date)}
              </span>
              <span className="flex min-w-0 items-center gap-2">
                <Crest src={match.awayCrest} size={14} />
                <span className="truncate">{match.awayTeam}</span>
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function ScorerList({ scorers }: { scorers: Scorer[] }) {
  return (
    <ol className="divide-y divide-border/60">
      {scorers.map((scorer, index) => (
        <li
          key={`${scorer.player}-${scorer.team}`}
          className="grid grid-cols-[1.75rem_1fr_auto] items-center gap-x-3 py-2.5 text-sm"
        >
          <span className="font-mono text-xs text-muted-foreground">{index + 1}</span>
          <span className="min-w-0">
            <span className="block truncate text-foreground">{scorer.player}</span>
            <span className="block truncate text-xs text-muted-foreground">{scorer.team}</span>
          </span>
          <span className="text-right">
            <span className="block font-mono font-semibold tabular-nums text-foreground">{scorer.goals}</span>
            <span className="block font-mono text-[11px] text-muted-foreground">
              {scorer.played ?? "–"} apps
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function DataCredit() {
  return (
    <p className="font-mono text-[11px] text-muted-foreground">
      Data from football-data.org, refreshed every 15 minutes. Kick-off times are UK time.
    </p>
  );
}
