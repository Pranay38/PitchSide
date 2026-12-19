import { describe, it, expect, vi, afterEach } from "vitest";
import { record, pairs, question } from "../src/app/lib/challenges";
import {
  rankThreads,
  related,
  threadLink,
  redditRows,
} from "../src/app/lib/redditRadar";
import { pathsFor, whistle } from "../src/app/lib/readingPaths";
import { redditFeed } from "../server/lib/reddit";
import type { BlogPost } from "../src/app/data/posts";
import { metricSchema } from "../src/app/lib/socialMetrics";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe("reader games", () => {
  it("rotates 55 questions with valid choices", () => {
    const bank = Array.from({ length: 55 }, (_, i) => question(i));
    expect(new Set(bank.map((q) => q.prompt)).size).toBe(55);
    for (const q of bank) {
      expect(q.answers[q.correct]).toBeTruthy();
      expect(new Set(q.answers).size).toBe(3);
    }
  });
  it("never pairs a player against himself", () => {
    expect(pairs).toHaveLength(36);
    expect(pairs.every(([a, b]) => a !== b)).toBe(true);
  });
  it("counts unique consecutive days only", () => {
    const one = record(null, 20, 1);
    expect(record(one, 20, 2)).toEqual(one);
    expect(record(one, 21, 0).streak).toBe(2);
    expect(record(one, 22, 0).streak).toBe(1);
  });
});
describe("Reddit", () => {
  it("canonicalizes permalinks and rejects unrelated links", () => {
    expect(
      threadLink("https://old.reddit.com/r/gunners/comments/abc/title/?x"),
    ).toEqual({
      sub: "Gunners",
      url: "https://www.reddit.com/r/Gunners/comments/abc/",
    });
    for (const url of [
      "https://www.reddit.com.fake/r/soccer/comments/abc",
      "https://www.reddit.com/r/test/comments/a",
      "https://u:p@reddit.com/r/soccer/comments/abc",
    ])
      expect(threadLink(url)).toBeUndefined();
  });
  it("excludes pinned posts and ranks fresh discussions once", () => {
    const data = {
      permalink: "/r/soccer/comments/abc/",
      created_utc: 10,
      title: "Arsenal transfer window",
      score: 10,
      num_comments: 12,
      upvote_ratio: 0.55,
    };
    const rows = redditRows([
      { data },
      { data: { ...data, stickied: true } },
      {
        data: {
          ...data,
          permalink: "/r/soccer/comments/def/",
          upvote_ratio: 0.99,
          created_utc: 1,
        },
      },
    ]);
    expect(rows).toHaveLength(2);
    expect(rankThreads([...rows, ...rows], "Split votes", 10000)).toEqual([
      rows[0],
    ]);
    expect(rankThreads(rows, "Early discussions", 90000000)).toHaveLength(0);
    expect(related(data.title, "Arsenal transfer plans")).toBe(true);
  });
  it("avoids network requests without approval", async () => {
    const mock = vi.fn();
    vi.stubGlobal("fetch", mock);
    vi.stubEnv("REDDIT_ACCESS_TOKEN", "");
    expect((await redditFeed()).threads).toEqual([]);
    expect(mock).not.toHaveBeenCalled();
  });
  it("handles upstream limits", async () => {
    vi.stubGlobal("fetch", async () => ({ status: 429 }));
    vi.stubEnv("REDDIT_ACCESS_TOKEN", "fixture");
    vi.stubEnv("REDDIT_USER_AGENT", "fixture");
    expect((await redditFeed()).notice).toContain("rate limit");
  });
});
const article = (id: string) =>
  ({
    id,
    title: id,
    club: "Roma",
    tags: ["Roma", "General"],
    excerpt: "<img>",
    date: "2026-01-01",
  }) as BlogPost;
it("keeps drafts, scheduled articles and duplicates out of reading paths", () => {
  const groups = pathsFor([
    article("a"),
    article("b"),
    { ...article("c"), isDraft: true },
    { ...article("d"), publishAt: "2999-01-01" },
  ]);
  expect(groups).toHaveLength(1);
  expect(groups[0].articles).toHaveLength(2);
});
it("escapes newsletter copy and encodes links", () => {
  const issue = whistle(article("a/b"), article("x"), "<b>");
  expect(issue.content).not.toContain("<img>");
  expect(issue.content).toContain("&lt;b&gt;");
  expect(issue.content).toContain("a%2Fb");
});
it("preserves legacy metrics and accepts Instagram labels", () => {
  const m = {
    id: "f001a74f-63d7-4b0c-8d8f-973453a0413f",
    channel: "Instagram",
    date: "2026-01-01",
    label: "Test",
    topic: "Roma",
    views: 0,
    follows: 0,
    shares: 0,
    saves: 0,
  };
  expect(metricSchema.parse(m)).toEqual(m);
  expect(
    metricSchema.parse({ ...m, format: "Reel", hook: "Blind pick" }).hook,
  ).toBe("Blind pick");
});
