"use client";
import { useEffect, useRef, useState } from "react";
import { channelUrl, type Edition } from "../lib/newsroom";
import { articleShareUrl } from "../lib/shareLinks";
import { trackContentEvent } from "../lib/analytics";

export function ArticleChannels({
  edition,
  id,
  slug,
  quote,
  author,
  title,
}: {
  title: string;
  edition?: Edition;
  id: string;
  slug?: string;
  quote: string;
  author: string;
}) {
  const [selection, setSelection] = useState("");

  const x = channelUrl(edition?.x, "x");
  const substack = channelUrl(edition?.substack, "substack");
  const [highlight, setHighlight] = useState("");
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    function readSelection() {
      const range = window.getSelection();
      const text = range?.toString().trim();
      if (text && text.length <= 200 && range?.rangeCount) {
        const parent = range.getRangeAt(0).commonAncestorContainer;
        const element =
          parent instanceof Element ? parent : parent.parentElement;
        if (element?.closest(".pitchside-article-content")) {
          setHighlight(text);
          return;
        }
      }
      setHighlight("");
    }
    document.addEventListener("selectionchange", readSelection);
    return () => document.removeEventListener("selectionchange", readSelection);
  }, []);
  function pick() {
    setSelection(highlight);
    setHighlight("");
    window.getSelection()?.removeAllRanges();
    panel.current?.scrollIntoView({ block: "center" });
  }
  const text = selection || quote;
  function download() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#082e25";
    ctx.fillRect(0, 0, 1080, 1350);
    ctx.fillStyle = "#c4f877";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText("THE TOUCHLINE DRIBBLE", 84, 118);
    ctx.fillRect(84, 167, 912, 4);
    ctx.font = "bold 68px Georgia";
    const lines: string[] = [];
    for (const word of (text === title ? text : "“" + text + "”").split(
      /\s+/,
    )) {
      const last = lines.at(-1);
      if (!last || ctx.measureText(last + " " + word).width > 910)
        lines.push(word);
      else lines[lines.length - 1] += " " + word;
    }
    ctx.fillStyle = "#fffdf2";
    const step = Math.min(88, 830 / lines.length);
    ctx.font = "bold " + Math.min(68, step * 0.82) + "px Georgia";
    lines.forEach((line, i) =>
      ctx.fillText(line, 84, 670 + (i - (lines.length - 1) / 2) * step, 910),
    );
    ctx.font = "36px sans-serif";
    ctx.fillText(author, 84, 1150, 910);
    ctx.fillStyle = "#c4f877";
    ctx.fillText("@thetouchlinedribble", 84, 1260);
    ctx.textAlign = "right";
    ctx.fillText("thetouchlinedribble.in", 996, 1260);
    const a = document.createElement("a");
    a.download = "touchline-" + id + ".png";
    a.href = canvas.toDataURL();
    a.click();
    trackContentEvent("share_download", {
      article_id: id,
      placement: "article_quote",
    });
  }
  const share =
    "https://twitter.com/intent/tweet?" +
    new URLSearchParams({
      text,
      url: articleShareUrl({ id, slug }, "x", "quote"),
    });
  return (
    <section
      ref={panel}
      aria-label="Share this article"
      className="mt-10 border-t-2 border-current pt-5"
    >
      {highlight && (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={pick}
          className="fixed bottom-28 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap bg-[#082e25] px-5 py-3 text-sm font-semibold text-white"
        >
          Make a quote card
        </button>
      )}
      {text !== title && (
        <blockquote className="my-5 font-newsreader text-3xl leading-tight">
          “{text}”
        </blockquote>
      )}
      <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold underline underline-offset-4">
        {text !== title && (
          <a target="_blank" rel="noopener noreferrer" href={share}>
            Share quote on X ↗
          </a>
        )}
        <button type="button" onClick={download}>
          {text === title ? "Save headline image" : "Save quote card"}
        </button>
        {selection && (
          <button type="button" onClick={() => setSelection("")}>
            Clear selection
          </button>
        )}
        <a href="https://www.instagram.com/thetouchlinedribble/">
          Follow on Instagram ↗
        </a>
        <a href={x || "https://x.com/TouchlineDribbl"}>
          {x ? "Discuss on X" : "Follow on X"} ↗
        </a>
        {substack && <a href={substack}>Read on Substack ↗</a>}
      </div>
    </section>
  );
}
