"use client";
import Link from "next/link";
import { useState } from "react";
import { outcomes } from "../lib/newsroom";
import { CopyResult } from "./Interactive";
type Entry = {
  id: string;
  title: string;
  path: string;
  made: string;
  prediction: string;
  review: string;
  outcome: string;
  reason: string;
  due: boolean;
};
export function RecordBook({ entries }: { entries: Entry[] }) {
  const [filter, setFilter] = useState("All"),
    [q, setQ] = useState("");
  const counts = outcomes.map(
    (v) => [v, entries.filter((e) => e.outcome === v).length] as const,
  );
  const matches = entries
    .filter(
      (e) =>
        (filter === "All" ||
          (filter === "Review due" ? e.due : e.outcome === filter)) &&
        (e.title + " " + e.prediction).toLowerCase().includes(q.toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(b.due) - Number(a.due) || a.review.localeCompare(b.review),
    );
  return (
    <>
      <dl className="grid grid-cols-2 sm:grid-cols-5 border-y border-border py-5 gap-4">
        {counts.map(([key, n]) => (
          <div key={key}>
            <dt className="text-sm">{key}</dt>
            <dd className="text-3xl font-bold">{n}</dd>
          </div>
        ))}
      </dl>
      <div className="my-6 flex flex-wrap gap-3">
        <input
          aria-label="Search predictions"
          className="bg-background border border-border rounded-lg p-3 min-w-0 flex-1"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search predictions"
        />
        <select
          className="rounded-lg border border-border p-3 bg-background"
          aria-label="Verdict"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["All", "Review due", ...outcomes].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      {!matches.length && entries.length > 0 && <p>No matching predictions.</p>}
      {matches.map((e) => (
        <article
          id={"call-" + e.id}
          key={e.id}
          className="border-t border-border py-7"
        >
          <strong>
            {e.outcome} · {e.due ? "Review due" : "Review date"} {e.review}
          </strong>
          <h2 className="my-3 font-headline text-2xl">{e.prediction}</h2>
          <p className="mb-4">{e.reason}</p>
          <Link className="underline" href={e.path}>
            {e.title} · {e.made}
          </Link>
          <CopyResult
            text={e.prediction + " — " + e.outcome}
            path={"/receipts#call-" + encodeURIComponent(e.id)}
          />
        </article>
      ))}
    </>
  );
}
