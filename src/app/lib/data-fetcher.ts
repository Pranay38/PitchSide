import fs from 'fs';
import path from 'path';

// League descriptions for the league hub pages. Live numbers (tables,
// scorers, fixtures) come from ./footballData, not from local files.
export async function getLeagueData(slug: string) {
  try {
    const dataPath = path.join(process.cwd(), 'data', 'leagues.json');
    if (fs.existsSync(dataPath)) {
      const allLeagues = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
      const league = Array.isArray(allLeagues) ? allLeagues.find((l: any) => l.slug === slug) : allLeagues[slug];
      if (league) return league;
    }
  } catch (error) {
    console.error("Failed to load league data:", error);
  }
  return null;
}
