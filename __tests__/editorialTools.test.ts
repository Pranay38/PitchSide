import { describe, expect, it } from "vitest";
import {
  groupHeadlines,
  totals,
  metricSchema,
} from "../src/app/lib/socialMetrics";
import { quizzes, scorers, timelines } from "../src/app/data/europe";
describe("newsroom signals", () => {
  it("groups related headlines, counts outlets and drops duplicate links", () => {
    const items = [
      { link: "a", source: "One", title: "Arsenal transfer news" },
      { link: "b", source: "Two", title: "Arsenal's new signing" },
      { link: "c", source: "One", title: "Chelsea vs Arsenal" },
    ];
    const groups = groupHeadlines([...items, items[0]], ["Arsenal", "Chelsea"]);
    expect(groups[0]).toMatchObject({ name: "Arsenal", sources: 2 });
    expect(groups[0].items).toHaveLength(3);
  });
  it("keeps distinct channels separate and combines case variations", () => {
    const m = metricSchema.parse({
      id: crypto.randomUUID(),
      channel: "Instagram",
      date: "2026-01-19",
      label: "Test",
      topic: "Derby",
      views: 150,
      shares: 2,
      saves: 8,
      follows: 4,
    });
    expect(
      totals([m, { ...m, topic: " derby " }, { ...m, channel: "X" }]),
    ).toMatchObject([
      { posts: 2, views: 300, follows: 8 },
      { posts: 1, channel: "X" },
    ]);
    expect(metricSchema.safeParse({ ...m, views: -1 }).success).toBe(false);
  });
});
describe("football interactives", () => {
  it("has five comparable milestones for each scorer", () => {
    for (const figures of Object.values(scorers)) {
      expect(figures).toHaveLength(5);
      expect(figures).toEqual([...figures].sort((a, b) => a - b));
    }
  });
  it("provides five answerable questions per round with explanations", () => {
    for (const round of quizzes) {
      expect(round.questions.length).toBe(5);
      for (const [, choices, correct, reason] of round.questions) {
        expect(choices[correct]).toBeTruthy();
        expect(reason.length).toBeGreaterThan(10);
      }
    }
  });
  it("orders each story and links its evidence", () => {
    for (const t of timelines) {
      const years = t.events.map((e) => Number(e[0]));
      expect(years).toEqual([...years].sort((a, b) => a - b));
      expect(t.source).toMatch(/^https:\/\/www.uefa.com/);
    }
  });
});
