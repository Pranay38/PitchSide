import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import { buildHtmlEditorialModel } from "../src/app/lib/articleModel";

const parseOnServer = (html: string) =>
  new JSDOM(`<!DOCTYPE html><html><body>${html}</body></html>`).window.document;

const content = [
  "<h2>How Barcelona Beat City's Press</h2>",
  "<p>Opening paragraph.</p>",
  `<div data-editorial-block="stats-card" data-title="Match numbers" data-items='${JSON.stringify(["xG | 1.34 | 0.82", "Shots | 16 | 8"])}' style="display:none"></div>`,
  `<div data-editorial-block="tactical-board" data-title="The winner" data-block-id="6b20025d4696b4f87d06a3f0" style="display:none"></div>`,
  "<p>Closing paragraph.</p>",
].join("");

describe("editorial blocks rendered on the server", () => {
  it("leaves blocks as hidden placeholders when no parser is available (the old server behaviour)", () => {
    const model = buildHtmlEditorialModel(content, undefined);
    expect(model.editorialKinds).toEqual([]);
    expect(model.html).toContain('data-editorial-block="stats-card"');
  });

  it("converts every block and heading when given the server parser", () => {
    const model = buildHtmlEditorialModel(content, parseOnServer);
    expect(model.editorialKinds).toEqual(["stats-card", "tactical-board"]);
    expect(model.headings.map((h) => h.text)).toContain("How Barcelona Beat City's Press");
    const serialized = JSON.stringify(model);
    expect(serialized).toContain("Match numbers");
    expect(serialized).toContain("6b20025d4696b4f87d06a3f0");
    expect(serialized).not.toContain('data-editorial-block=\\"stats-card\\"');
  });
});

describe("auto internal links on a server-rendered article", () => {
  it("adds at most eight links across the whole article", () => {
    const paragraphs = Array.from({ length: 20 }, () => "<p>Barcelona beat Man City in the Champions League. Arsenal, Chelsea, Liverpool, Spurs, PSG and Bayern watched.</p>").join("");
    const model = buildHtmlEditorialModel(paragraphs, parseOnServer);
    const links = JSON.stringify(model.richBlocks).match(/auto-internal-link/g) ?? [];
    expect(links.length).toBeLessThanOrEqual(8);
    expect(links.length).toBeGreaterThan(0);
  });
});
