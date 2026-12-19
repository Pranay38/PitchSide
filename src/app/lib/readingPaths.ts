import type { BlogPost } from "../data/posts";
import { publishedPosts } from "./matchdayContent";
export function pathsFor(posts: BlogPost[]) {
  const groups = new Map<
    string,
    { label: string; articles: { title: string; url: string; date: string }[] }
  >();
  for (const p of publishedPosts(posts)) {
    const seen = new Set<string>();
    for (const tag of [p.club, p.playerName, ...(p.tags || [])]) {
      const label = tag?.trim(),
        key = label?.toLowerCase();
      if (
        !key ||
        !label ||
        seen.has(key) ||
        /^(general|news|football|opinion|instigator|explainer|other|none|n\/a|all|undefined)$/.test(
          key,
        )
      )
        continue;
      seen.add(key);
      const group = groups.get(key) || {
        label,
        articles: [] as { title: string; url: string; date: string }[],
      };
      group.articles.push({
        title: p.title,
        url: "/post/" + encodeURIComponent(p.slug || p.id),
        date: (p.publishAt || p.date || "").slice(0, 10),
      });
      groups.set(key, group);
    }
  }
  return [...groups.values()]
    .filter((g) => g.articles.length > 1)
    .sort(
      (a, b) =>
        b.articles.length - a.articles.length || a.label.localeCompare(b.label),
    );
}
const escapeHtml = (v: string) =>
  v
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function whistle(opinion: BlogPost, lesson: BlogPost, note: string) {
  const section = (p: BlogPost, label: string) =>
    "<h2>" +
    label +
    "</h2><h3>" +
    escapeHtml(p.title) +
    "</h3><p>" +
    escapeHtml(p.excerpt || "") +
    '</p><p><a href="https://www.thetouchlinedribble.in/post/' +
    encodeURIComponent(p.slug || p.id) +
    '?utm_source=weekly_whistle&amp;utm_medium=email">Read the article</a></p>';
  return {
    subject: "The Weekly Whistle — " + opinion.title,
    content:
      "<h1>The Weekly Whistle</h1><p>" +
      escapeHtml(note.trim()).replaceAll("\n", "<br>") +
      "</p>" +
      section(opinion, "The argument") +
      section(lesson, "One thing to learn") +
      "<p>Pranay · The Touchline Dribble</p>",
  };
}
