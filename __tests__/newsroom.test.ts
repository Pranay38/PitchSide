import { describe, expect, it } from "vitest";
import {
  articlePath,
  channelUrl,
  editionError,
  publicPrediction,
  reviewDue,
  topicFor,
} from "../src/app/lib/newsroom";
import { BlogPostSchema, EditionSchema } from "../src/app/lib/schemas";
import { readingSession } from "../src/app/lib/readingSession";
import { selectRelatedReading } from "../src/app/lib/matchdayContent";
import type { BlogPost } from "../src/app/data/posts";

function storage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) || null,
    setItem: (key: string, value: string) => data.set(key, value),
  };
}
const post = {
  id: "42",
  slug: "testing",
  title: "Test",
  date: "2025-01-01",
  club: "General",
  tags: [],
  content: "",
  excerpt: "",
  readTime: "",
  coverImage: "",
} as BlogPost;
describe("social distribution", () => {
  it("strips tracking parameters and rejects lookalike hosts and non-post links", () => {
    expect(
      channelUrl("https://www.instagram.com/reel/Foo_92/?igsh=secret", "reel"),
    ).toBe("https://www.instagram.com/reel/Foo_92/");
    expect(
      channelUrl("https://x.com/TouchlineDribbl/status/123?s=5", "x"),
    ).toBe("https://x.com/TouchlineDribbl/status/123");
    expect(channelUrl("https://x.com.evil.test/name/status/123", "x")).toBe("");
    expect(channelUrl("https://www.instagram.com/user/", "reel")).toBe("");
    expect(channelUrl("javascript:alert(1)", "substack")).toBe("");
    expect(
      channelUrl("https://news.substack.com/p/test?token=123", "substack"),
    ).toBe("https://news.substack.com/p/test");
  });
  it("preserves distribution fields on editor reload and rejects malformed dates", () => {
    const edition = {
      reel: "https://instagram.com/reel/example/",
      topic: "history",
    };
    expect(BlogPostSchema.parse({ ...post, edition }).edition).toEqual(edition);
    expect(EditionSchema.safeParse({ reviewDate: "2026-02-30" }).success).toBe(
      false,
    );
    expect(topicFor({ ...post, edition })?.key).toBe("history");
    expect(editionError({ x: "https://www.instagram.com" })).toBeTruthy();
  });
  it("keeps previews out of tracked URLs and related reading", () => {
    const draft = {
      ...post,
      isDraft: true,
      previewToken: "secret",
      id: "draft",
      title: "draft",
    };
    expect(articlePath(draft, "x")).not.toContain("secret");
    expect(articlePath(post, "instagram")).toContain("utm_source=instagram");
    expect(articlePath(post, "substack")).toContain("utm_medium=email");
    expect(selectRelatedReading(post, [draft]).fallback).toBeUndefined();
  });
  it("requires dated predictions and reasons for resolved calls", () => {
    const edition = { prediction: "A call", reviewDate: "2026-09-01" };
    expect(publicPrediction(edition)).toBe(true);
    expect(publicPrediction({ ...edition, outcome: "Wrong" })).toBe(false);
    expect(reviewDue({ ...post, edition }, "2026-09-01")).toBe(true);
    expect(
      reviewDue(
        { ...post, edition: { ...edition, outcome: "Correct" } },
        "2026-09-02",
      ),
    ).toBe(false);
  });
  it("counts distinct reads once per session and credits the previous source for returns", () => {
    const tab = storage(),
      device = storage(),
      now = Date.now();
    const read = (id: string, delta: number) =>
      readingSession(id, "instagram", now + delta, tab, device);
    expect(read("1", 0).first).toBe(true);
    expect(read("1", 1).first).toBe(false);
    expect(read("2", 2).second).toBe(true);
    expect(read("3", 3).second).toBe(false);
    expect(read("3", 1800004).first).toBe(true);
    expect(
      readingSession("4", "x", now + 2 * 86400000, storage(), device),
    ).toMatchObject({
      returning: true,
      priorSource: "instagram",
      second: false,
    });
    expect(read("5", 10 * 86400000).returning).toBe(false);
  });
});
