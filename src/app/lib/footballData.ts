// Live football data from football-data.org, fetched on the server and cached
// by Next for 15 minutes. Every function returns null when the API key is
// missing or the request fails, so pages can hide the section instead of
// showing stale or invented numbers.

const BASE_URL = "https://api.football-data.org/v4";
const REVALIDATE_SECONDS = 900;

// The free API tier allows 10 requests a minute. Pages use these shared
// values so identical URLs hit one cached response instead of new requests.
export const MATCH_WINDOW_DAYS = 7;
export const TOP_SCORERS_LIMIT = 10;

export const LEAGUE_COMPETITIONS: Record<string, string> = {
  "premier-league": "PL",
  "la-liga": "PD",
  "serie-a": "SA",
  bundesliga: "BL1",
  "ligue-1": "FL1",
};

export type StandingRow = {
  position: number;
  team: string;
  crest: string | null;
  played: number;
  won: number;
  draw: number;
  lost: number;
  goalDifference: number;
  points: number;
};

export type Scorer = {
  player: string;
  team: string;
  goals: number;
  assists: number | null;
  played: number | null;
};

export type Match = {
  id: number;
  utcDate: string;
  status: string;
  matchday: number | null;
  homeTeam: string;
  awayTeam: string;
  homeCrest: string | null;
  awayCrest: string | null;
  homeScore: number | null;
  awayScore: number | null;
};

async function request<T>(path: string): Promise<T | null> {
  const key = process.env.FOOTBALL_DATA_KEY;
  if (!key) return null;
  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      headers: { "X-Auth-Token": key },
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      console.error(`football-data ${path} failed: ${response.status}`);
      return null;
    }
    return (await response.json()) as T;
  } catch (error) {
    console.error(`football-data ${path} failed`, error);
    return null;
  }
}

const teamName = (team: any): string =>
  team?.shortName || team?.name || "Unknown";

export async function getStandings(competition: string): Promise<StandingRow[] | null> {
  const data = await request<any>(`/competitions/${competition}/standings`);
  const total =
    data?.standings?.find((s: any) => s.type === "TOTAL") || data?.standings?.[0];
  if (!total?.table?.length) return null;
  return total.table.map((row: any) => ({
    position: row.position,
    team: teamName(row.team),
    crest: row.team?.crest || null,
    played: row.playedGames ?? 0,
    won: row.won ?? 0,
    draw: row.draw ?? 0,
    lost: row.lost ?? 0,
    goalDifference: row.goalDifference ?? 0,
    points: row.points ?? 0,
  }));
}

export async function getTopScorers(competition: string, limit = 10): Promise<Scorer[] | null> {
  const data = await request<any>(`/competitions/${competition}/scorers?limit=${limit}`);
  if (!data?.scorers?.length) return null;
  return data.scorers.slice(0, limit).map((entry: any) => ({
    player: entry.player?.name || "Unknown",
    team: teamName(entry.team),
    goals: entry.goals ?? 0,
    assists: entry.assists ?? null,
    played: entry.playedMatches ?? null,
  }));
}

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** Matches from `daysBack` days ago to `daysAhead` days from now. */
export async function getMatches(
  competition: string,
  daysBack: number,
  daysAhead: number,
): Promise<Match[] | null> {
  const now = Date.now();
  const from = isoDay(new Date(now - daysBack * 86400000));
  const to = isoDay(new Date(now + daysAhead * 86400000));
  const data = await request<any>(
    `/competitions/${competition}/matches?dateFrom=${from}&dateTo=${to}`,
  );
  if (!data?.matches) return null;
  return data.matches.map((m: any) => ({
    id: m.id,
    utcDate: m.utcDate,
    status: m.status,
    matchday: m.matchday ?? null,
    homeTeam: teamName(m.homeTeam),
    awayTeam: teamName(m.awayTeam),
    homeCrest: m.homeTeam?.crest || null,
    awayCrest: m.awayTeam?.crest || null,
    homeScore: m.score?.fullTime?.home ?? null,
    awayScore: m.score?.fullTime?.away ?? null,
  }));
}

export function splitMatches(matches: Match[]) {
  const results = matches
    .filter((m) => m.status === "FINISHED")
    .sort((a, b) => Date.parse(b.utcDate) - Date.parse(a.utcDate));
  const upcoming = matches
    .filter((m) => m.status === "SCHEDULED" || m.status === "TIMED")
    .sort((a, b) => Date.parse(a.utcDate) - Date.parse(b.utcDate));
  return { results, upcoming };
}
