import { analyticsSlug } from "./growth";

export function readingSession(
  postId: string,
  source: string | undefined,
  now: number,
  tab: Pick<Storage, "getItem" | "setItem">,
  device: Pick<Storage, "getItem" | "setItem">,
) {
  const previous = Number(device.getItem("ttd_last_read"));
  const age = now - previous;
  const returning = previous > 0 && age >= 86400000 && age <= 7 * 86400000;
  const priorSource = analyticsSlug(device.getItem("ttd_last_channel"));
  const newSession = now - Number(tab.getItem("ttd_read_time")) >= 1800000;
  const articles = new Set(
    newSession
      ? []
      : (tab.getItem("ttd_articles") || "").split(",").filter(Boolean),
  );
  const first = !articles.has(postId);
  const second = first && articles.size === 1;
  articles.add(postId);
  tab.setItem("ttd_read_time", String(now));
  tab.setItem("ttd_articles", [...articles].join(","));
  device.setItem("ttd_last_read", String(now));
  device.setItem("ttd_last_channel", analyticsSlug(source) || "unattributed");
  return { first, second, returning, priorSource };
}
