import { z } from "zod";
export const metricSchema = z.object({
  id: z.uuid(),
  channel: z.enum(["Instagram", "X"]),
  format: z.string().trim().max(60).optional(),
  hook: z.string().trim().max(120).optional(),
  topic: z.string().trim().min(1).max(100),
  date: z.iso.date(),
  label: z.string().trim().min(1).max(180),
  follows: z.number().int().min(0).max(1e9),
  views: z.number().int().min(0).max(1e10),
  shares: z.number().int().min(0).max(1e9),
  saves: z.number().int().min(0).max(1e9),
});
export type Metric = z.infer<typeof metricSchema>;
export function totals(rows: Metric[]) {
  const groups = new Map<
    string,
    {
      topic: string;
      channel: string;
      follows: number;
      views: number;
      shares: number;
      saves: number;
      posts: number;
    }
  >();
  for (const m of rows) {
    const key = m.channel + "-" + m.topic.trim().toLowerCase();
    const row = groups.get(key) || {
      topic: m.topic,
      channel: m.channel,
      follows: 0,
      views: 0,
      shares: 0,
      saves: 0,
      posts: 0,
    };
    row.posts++;
    for (const k of ["follows", "views", "shares", "saves"] as const)
      row[k] += m[k];
    groups.set(key, row);
  }
  return Array.from(groups.values()).sort(
    (a, b) => b.follows - a.follows || b.views - a.views,
  );
}
export function groupHeadlines<
  T extends { title: string; source: string; link: string },
>(news: T[], clubs: string[]) {
  const patterns = [
    ...clubs
      .filter((c) => c.length >= 3)
      .map((c) => [c, [c.toLowerCase()]] as const),
    ["Transfers", ["transfer", "signing", "loan deal", "contract"]],
    ["Injuries", ["injury", "injured", "ruled out"]],
    ["Refereeing", ["var", "penalty", "referee", "offside"]],
    ["Managers", ["sacked", "manager", "coach"]],
    ["Champions League", ["champions league"]],
  ] as const;
  return patterns
    .map(([name, terms]) => {
      const items = new Map<string, T>();
      for (const n of news) {
        const title =
          " " + n.title.toLowerCase().replace(/[^\p{L}\d]+/gu, " ") + " ";
        if (terms.some((t) => title.includes(" " + t + " ")))
          items.set(n.link, n);
      }
      return {
        name,
        items: Array.from(items.values()),
        sources: new Set(Array.from(items.values(), (n) => n.source)).size,
      };
    })
    .filter((g) => g.items.length > 0)
    .sort((a, b) => b.sources - a.sources || b.items.length - a.items.length);
}
