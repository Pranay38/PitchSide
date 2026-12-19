export const subs = [
  "soccer",
  "football",
  "PremierLeague",
  "Barca",
  "realmadrid",
  "reddevils",
  "Gunners",
  "LiverpoolFC",
  "chelseafc",
  "footballtactics",
  "ChampionsLeague",
];
export function threadLink(value: string) {
  try {
    const u = new URL(value.trim());
    if (
      u.protocol !== "https:" ||
      u.port ||
      u.username ||
      u.password ||
      !/^((www|old|new|m)\.)?reddit\.com$/i.test(u.hostname)
    )
      return;
    const m = u.pathname.match(
      /^\/r\/([a-z0-9_]+)\/comments\/([a-z0-9]+)(?:\/|$)/i,
    );
    if (!m) return;
    const sub = subs.find((s) => s.toLowerCase() === m[1].toLowerCase());
    if (sub)
      return {
        sub,
        url:
          "https://www.reddit.com/r/" +
          sub +
          "/comments/" +
          m[2].toLowerCase() +
          "/",
      };
  } catch {
    return;
  }
}
export type Thread = {
  url: string;
  sub: string;
  title: string;
  time: number;
  comments: number | null;
  score: number | null;
  ratio: number | null;
};
export function redditRows(list: unknown): Thread[] {
  if (!Array.isArray(list)) return [];
  return list.flatMap((child) => {
    const d = child?.data;
    if (
      !d ||
      d.stickied ||
      d.over_18 ||
      d.removed_by_category ||
      d.is_robot_indexable === false ||
      d.title === "[removed]" ||
      d.title === "[deleted]" ||
      typeof d.permalink !== "string" ||
      typeof d.title !== "string" ||
      !Number.isFinite(d.created_utc)
    )
      return [];
    const ref = threadLink("https://www.reddit.com" + d.permalink);
    if (!ref) return [];
    return [
      {
        ...ref,
        title: d.title.slice(0, 300),
        time: d.created_utc * 1000,
        comments: Number.isInteger(d.num_comments) ? d.num_comments : null,
        score: Number.isInteger(d.score) ? d.score : null,
        ratio: typeof d.upvote_ratio === "number" ? d.upvote_ratio : null,
      },
    ];
  });
}
export function rankThreads(rows: Thread[], view: string, now: number) {
  const heat = (t: Thread) =>
    ((t.comments || 0) * 3 + Math.max(t.score || 0, 0)) /
    Math.pow(2 + Math.max(0, now - t.time) / 3600000, 1.2);
  return [...new Map(rows.map((t) => [t.url, t])).values()]
    .filter((t) =>
      view === "Split votes"
        ? t.ratio !== null &&
          t.ratio >= 0.25 &&
          t.ratio <= 0.75 &&
          (t.comments || 0) >= 5
        : view === "Early discussions"
          ? now - t.time < 86400000 &&
            t.comments !== null &&
            t.comments > 0 &&
            t.comments < 30
          : true,
    )
    .sort((a, b) =>
      view === "Newest"
        ? b.time - a.time
        : heat(b) - heat(a) || b.time - a.time,
    );
}
const ignore = new Set(
  "this that they what when from about after with have will more than their would could should into been best most which there just against football player players league premier match thread post team season discussion".split(
    " ",
  ),
);
export function related(a: string, b: string) {
  const words = (s: string) =>
    new Set(
      (s.toLowerCase().match(/[\p{L}\d]{4,}/gu) || []).filter(
        (w) => !ignore.has(w),
      ),
    );
  const x = words(a),
    y = words(b);
  return (
    a.trim().toLowerCase() === b.trim().toLowerCase() ||
    [...x].filter((w) => y.has(w)).length >= 2
  );
}
