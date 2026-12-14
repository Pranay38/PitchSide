import { describe, expect, it } from "vitest";
import { injectInternalLinks } from "../src/app/lib/autoInternalLinks";

describe("injectInternalLinks", () => {
  it("never links inside an attribute", () => {
    const html = '<h3 id="barcelona-2-1-man-city">Barcelona 2–1 Man City</h3><p>Barcelona won.</p>';
    expect(injectInternalLinks(html)).toBe(
      '<h3 id="barcelona-2-1-man-city">Barcelona 2–1 Man City</h3><p><a href="/club/barcelona" class="auto-internal-link">Barcelona</a> won.</p>',
    );
  });

  it("skips headings and existing links, and links each entity once", () => {
    const html = '<h2>Arsenal</h2><p><a href="/x">Arsenal</a> and Arsenal, then Arsenal again.</p>';
    const out = injectInternalLinks(html);
    expect(out.match(/auto-internal-link/g)).toHaveLength(1);
    expect(out).toContain('<a href="/x">Arsenal</a> and <a href="/club/arsenal" class="auto-internal-link">Arsenal</a>, then Arsenal again.');
  });

  it("links different entities in the same paragraph", () => {
    const out = injectInternalLinks("<p>Barcelona beat Man City in the Champions League.</p>");
    expect(out).toBe(
      '<p><a href="/club/barcelona" class="auto-internal-link">Barcelona</a> beat <a href="/club/manchester-city" class="auto-internal-link">Man City</a> in the <a href="/topic/champions-league" class="auto-internal-link">Champions League</a>.</p>',
    );
  });

  it("caps automatic links at eight", () => {
    const out = injectInternalLinks("<p>Arsenal Barcelona Real Madrid Bayern PSG Liverpool Chelsea Spurs Bundesliga Serie A</p>");
    expect(out.match(/auto-internal-link/g)).toHaveLength(8);
  });
});

describe("injectInternalLinks across blocks", () => {
  it("links each entity once and at most eight times per article when given a shared budget", async () => {
    const { createInternalLinkBudget } = await import("../src/app/lib/autoInternalLinks");
    const budget = createInternalLinkBudget();
    const blocks = Array.from({ length: 12 }, () =>
      injectInternalLinks("<p>Barcelona, Arsenal, Chelsea, Liverpool, Spurs, PSG, Bayern, Real Madrid, Bundesliga, Serie A</p>", budget),
    );
    const total = blocks.join("").match(/auto-internal-link/g) ?? [];
    expect(total).toHaveLength(8);
    expect(blocks[0].match(/auto-internal-link/g)).toHaveLength(8);
    expect(blocks[1]).not.toContain("auto-internal-link");
  });
});
