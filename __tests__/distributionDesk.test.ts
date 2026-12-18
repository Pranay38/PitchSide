// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi, afterEach } from "vitest";
import { ChannelDesk } from "../src/app/components/admin/ChannelDesk";
import { EditionPanel } from "../src/app/components/editor/EditionPanel";
import { ChannelReport } from "../src/app/components/admin/ChannelReport";
import type { BlogPost } from "../src/app/data/posts";

vi.stubGlobal("React", React);
vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
const host = document.createElement("div");
const root = createRoot(host);
afterEach(() => {
  act(() => root.render(null));
});

it("offers tracked article links only on published rows", () => {
  const post = {
    id: "1",
    title: "Live",
    slug: "live",
    date: "2025-06-01",
  } as BlogPost;
  const posts = [
    post,
    { ...post, id: "2", title: "Draft", slug: "draft", isDraft: true },
    {
      ...post,
      id: "3",
      title: "Future",
      slug: "future",
      publishAt: "2100-01-01",
    },
  ];
  act(() =>
    root.render(React.createElement(ChannelDesk, { posts, edit: vi.fn() })),
  );
  expect(host.textContent?.match(/Copy article link/g)).toHaveLength(3);
  const select = host.querySelector("select")!;
  act(() => {
    select.value = "drafts";
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  expect(host.textContent).not.toContain("Copy article link");
});
it("flags an invalid Reel and accepts an edited public URL", () => {
  const change = vi.fn();
  act(() =>
    root.render(
      React.createElement(EditionPanel, {
        value: { reel: "invalid" },
        change,
        seriesName: "",
        setSeriesName: vi.fn(),
        checks: { Cover: false },
      }),
    ),
  );
  expect(host.querySelector('[role="alert"]')?.textContent).toContain(
    "Instagram",
  );
  const field = host.querySelector('input[type="url"]')!;
  act(() => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(field, "https://www.instagram.com/reel/example/");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect(change).toHaveBeenCalledWith({
    reel: "https://www.instagram.com/reel/example/",
  });
});
it("keeps Instagram and X article results separate", () => {
  const row = {
    postId: "1",
    reads: 4,
    ends: 2,
    seconds: 1,
    returns: 0,
    subscriptions: 1,
  };
  act(() =>
    root.render(
      React.createElement(ChannelReport, {
        rows: [
          { ...row, source: "instagram", title: "Reel story" },
          { ...row, source: "x", title: "X story" },
        ],
      }),
    ),
  );
  const select = host.querySelector("select")!;
  expect(host.querySelector("tbody")?.textContent).toContain("Reel story");
  act(() => {
    select.value = "x";
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  expect(host.querySelector("tbody")?.textContent).toContain("X story");
  expect(host.querySelector("tbody")?.textContent).not.toContain("Reel story");
});
