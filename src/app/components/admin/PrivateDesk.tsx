"use client";
import { useState, useEffect, useCallback } from "react";
import type { BlogPost } from "../../data/posts";
import { publishedPosts } from "../../lib/matchdayContent";
import {
  agenda,
  channels,
  seriesNames,
  stages,
  safeLink,
  newBrief,
  draftId,
  type Brief,
} from "../../lib/desk";
import { SocialMetrics } from "./SocialMetrics";
import { groupHeadlines } from "../../lib/socialMetrics";
import { allClubNames } from "../../data/clubs";
import { DesignStudio } from "./DesignStudio";
import { ChannelReport, type ChannelRow } from "./ChannelReport";
import s from "./Desk.module.css";

type News = { title: string; link: string; source: string; pubDate: string };
async function request(path: string, method = "GET", body?: unknown) {
  const res = await fetch("/api/" + path, {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json", "x-csrf-token": "1" },
    body: JSON.stringify(body),
  });
  const result = await res.json();
  if (!res.ok)
    throw new Error(
      result.error || "Request failed. Check your session and retry.",
    );
  return result;
}
function Radar({
  posts,
  open,
}: {
  posts: BlogPost[];
  open: (b: Brief) => void;
}) {
  const [news, setNews] = useState<News[]>([]),
    [status, setStatus] = useState(""),
    [query, setQuery] = useState("");
  async function refresh() {
    setStatus("Checking feeds…");
    try {
      const { news } = await request("news");
      setNews(news.filter((n: News) => safeLink(n.link)));
      setStatus(news.length ? "" : "No headlines available. Try again later.");
    } catch {
      setStatus("Feeds unavailable. You can still use the archive.");
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  const match = (t: string) =>
    t.toLowerCase().includes(query.trim().toLowerCase());
  const groups = groupHeadlines(
    news.filter((n) => match(n.title)),
    allClubNames,
  ).slice(0, 6);
  const archive = publishedPosts(posts);
  const old = archive.filter(
    (p) =>
      match(p.title + " " + (p.tags || []).join(" ")) &&
      Date.parse(p.updatedAt || p.publishAt || p.date) <
        Date.now() - 90 * 86400000,
  );
  return (
    <>
      <div className={s.row}>
        <input
          aria-label="Filter headlines and archive"
          placeholder="Search by club, player or subject"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button onClick={refresh}>Refresh feeds</button>
      </div>
      {groups.length > 0 && (
        <section>
          <h3>What the papers are covering</h3>
          <small>
            Ranked by distinct outlets in this feed, then headline count.
            Compare coverage before choosing an angle.
          </small>
          {groups.map((g) => {
            const related = archive.filter((p) =>
              [p.title, p.club, ...(p.tags || [])]
                .join(" ")
                .toLowerCase()
                .includes(g.name.toLowerCase()),
            );
            return (
              <details className="border-b border-border py-3" key={g.name}>
                <summary className="cursor-pointer">
                  <b>{g.name}</b> · {g.sources} outlets · {g.items.length}{" "}
                  headlines · {related.length} in our archive
                </summary>
                <div className={s.line}>
                  {g.items.slice(0, 5).map((n) => (
                    <a
                      target="_blank"
                      rel="noreferrer"
                      key={n.link}
                      href={n.link}
                    >
                      {n.source} · {n.title}
                    </a>
                  ))}
                  {related.length > 0 && (
                    <span>Last covered in {related[0].title}</span>
                  )}
                  <button
                    onClick={() =>
                      open({
                        ...newBrief(
                          g.name + " — " + g.items[0].title.slice(0, 165),
                          g.items
                            .slice(0, 5)
                            .map((n) => n.link)
                            .join("\n"),
                          related[0]?.id,
                        ),
                        stage: "Research",
                      })
                    }
                  >
                    Collect sources in a brief
                  </button>
                </div>
              </details>
            );
          })}
        </section>
      )}
      <div className={s.grid}>
        <div>
          <h3>Football headlines</h3>
          <small>Open the source to check the story before writing.</small>
          <p>{status}</p>
          {news
            .filter((n) => match(n.title))
            .slice(0, 16)
            .map((n) => (
              <div key={n.link} className={s.line}>
                <small>
                  {n.source} · {new Date(n.pubDate).toLocaleDateString("en-GB")}
                </small>
                <a target="_blank" rel="noreferrer" href={n.link}>
                  {n.title} ↗
                </a>
                <button
                  onClick={() => open(newBrief(n.title.slice(0, 240), n.link))}
                >
                  Start with this source
                </button>
              </div>
            ))}
        </div>
        <div>
          <h3>Worth revisiting</h3>
          <small>Published pieces untouched for 90 days. What changed?</small>
          {!old.length && <p>No matching articles.</p>}
          {old.slice(0, 16).map((p) => (
            <div className={s.line} key={p.id}>
              <small>
                {new Date(p.updatedAt || p.date).toLocaleDateString("en-GB")} ·{" "}
                {p.club}
              </small>
              <strong>{p.title}</strong>
              <button
                onClick={() =>
                  open({
                    ...newBrief(p.title.slice(0, 240), "", p.id),
                    series: "The Receipts",
                  })
                }
              >
                Plan follow-up
              </button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
function Review() {
  const [rows, setRows] = useState<ChannelRow[] | null>(null),
    [error, setError] = useState(false);
  useEffect(() => {
    request("sys?route=analytics")
      .then((r) => setRows(r.channels || []))
      .catch(() => setError(true));
  }, []);
  return error ? (
    <p role="alert">Could not load the report. Reopen this tab to retry.</p>
  ) : rows ? (
    <ChannelReport rows={rows} />
  ) : (
    <p>Loading activity…</p>
  );
}
export default function PrivateDesk({
  posts,
  onEdit,
}: {
  posts: BlogPost[];
  onEdit: (post: BlogPost) => void;
}) {
  const [items, setItems] = useState<Brief[]>([]),
    [b, setBrief] = useState<Brief | null>(null),
    [mode, setMode] = useState("Idea bank");
  const [query, setQuery] = useState(""),
    [stage, setStage] = useState("All stages"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);
  const load = useCallback(async () => {
    setError("");
    try {
      setItems((await request("newsroom")).items);
      setLoaded(true);
    } catch {
      setError(
        "Could not load your private briefs. Check your admin session and retry.",
      );
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function open(brief: Brief | null, view = "Brief") {
    if (busy || (dirty && !confirm("Discard unsaved changes to this brief?")))
      return;
    setDirty(!!brief && !brief.version);
    setBrief(brief);
    setMode(view);
    setError("");
  }
  function update(fields: Partial<Brief>) {
    if (!b) return;
    setBrief({ ...b, ...fields });
    setDirty(true);
    setError("");
  }
  async function save(remove = false, convert = false) {
    if (!b || busy) return;
    if (
      remove &&
      !confirm(
        "Delete this brief and its private notes? Any linked article will remain in Posts.",
      )
    )
      return;
    if (!remove && !b.title.trim()) {
      setError("Give this brief a working title.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { item } =
        convert && !dirty
          ? { item: b }
          : await request(
              "newsroom",
              remove ? "DELETE" : "POST",
              remove ? { id: b.id, version: b.version } : b,
            );
      setItems((prev) => [
        ...(remove ? [] : [item]),
        ...prev.filter((v) => v.id !== b.id),
      ]);
      setDirty(false);
      setBrief(remove ? null : item);
      if (remove) setMode("Idea bank");
      if (convert) {
        const { post } = await request("newsroom?action=draft", "POST", {
          id: item.id,
          version: item.version,
        });
        onEdit(post);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed. Retry.");
    } finally {
      setBusy(false);
    }
  }
  const draft = b && posts.find((p) => p.id === draftId(b.id));
  const visible = items.filter(
    (v) =>
      (stage === "All stages" || stage === v.stage) &&
      [v.title, v.angle, v.notes, v.series, v.sources]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const dates = agenda(items);
  const linked = posts.find((p) => p.id === b?.postId);
  return (
    <section className={s.desk}>
      <div className={s.row}>
        <div>
          <small>THE TOUCHLINE DRIBBLE / PRIVATE</small>
          <h2>Newsroom</h2>
        </div>
        {loaded && !b && (
          <button className={s.primary} onClick={() => open(newBrief())}>
            + New idea
          </button>
        )}
        {b && (
          <button disabled={busy} onClick={() => open(null, "Idea bank")}>
            ← Idea bank
          </button>
        )}
      </div>
      {!loaded ? (
        error ? (
          <>
            <p role="alert">{error}</p>
            <button onClick={load}>Retry</button>
          </>
        ) : (
          <p>Opening the newsroom…</p>
        )
      ) : (
        <>
          <nav className={s.tabs}>
            {(b
              ? ["Brief", "Design studio"]
              : [
                  "Idea bank",
                  "Topic radar",
                  "Calendar",
                  "Performance",
                  "Design studio",
                ]
            ).map((v) => (
              <button
                key={v}
                aria-pressed={mode === v}
                onClick={() =>
                  !b && v === "Design studio" ? open(newBrief(), v) : setMode(v)
                }
              >
                {v}
              </button>
            ))}
          </nav>
          {b ? (
            <fieldset disabled={busy} className={s.stack}>
              <div className={s.grid}>
                <label>
                  Working title
                  <input
                    value={b.title}
                    maxLength={240}
                    onChange={(e) => update({ title: e.target.value })}
                    placeholder="Which moment changed your mind?"
                  />
                </label>
                <label>
                  Series
                  <select
                    value={b.series}
                    onChange={(e) =>
                      update({ series: e.target.value as Brief["series"] })
                    }
                  >
                    {seriesNames.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Related article
                <select
                  value={b.postId}
                  onChange={(e) => {
                    const p = posts.find((p) => p.id === e.target.value);
                    update({
                      postId: e.target.value,
                      title: b.title || p?.title.slice(0, 240) || "",
                    });
                  }}
                >
                  <option value="">Standalone idea</option>
                  {posts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.isDraft ? "Draft · " : ""}
                      {p.title}
                    </option>
                  ))}
                </select>
              </label>
              <div hidden={mode !== "Brief"}>
                <div className={s.stack}>
                  <label>
                    Stage
                    <select
                      value={b.stage}
                      onChange={(e) =>
                        update({ stage: e.target.value as Brief["stage"] })
                      }
                    >
                      {stages.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Your argument
                    <textarea
                      maxLength={4000}
                      rows={3}
                      value={b.angle}
                      onChange={(e) => update({ angle: e.target.value })}
                      placeholder="What did you see, and what would change your mind?"
                    />
                  </label>
                  <label>
                    Research notebook
                    <textarea
                      maxLength={12000}
                      rows={6}
                      value={b.notes}
                      onChange={(e) => update({ notes: e.target.value })}
                      placeholder="Match minutes, observations, evidence and the strongest counterargument"
                    />
                  </label>
                  <label>
                    Sources · one URL per line
                    <textarea
                      rows={3}
                      maxLength={6000}
                      value={b.sources}
                      onChange={(e) => update({ sources: e.target.value })}
                    />
                  </label>
                  {b.sources.split("\n").map((link, i) =>
                    safeLink(link) ? (
                      <a
                        key={i}
                        href={link.trim()}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {new URL(link).host} ↗
                      </a>
                    ) : null,
                  )}
                  <h3>Planned dates</h3>
                  <small>
                    For your calendar only. Nothing publishes automatically.
                  </small>
                  <div className={s.grid}>
                    {channels.map((c) => (
                      <label key={c}>
                        {c}
                        <input
                          type="date"
                          value={b.dates[c]}
                          onChange={(e) =>
                            update({
                              dates: { ...b.dates, [c]: e.target.value },
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              {mode === "Design studio" && linked && (
                <div className={s.row}>
                  <button
                    onClick={() =>
                      update({
                        design: {
                          ...b.design,
                          headline: linked.title.slice(0, 240),
                        },
                      })
                    }
                  >
                    Use article title
                  </button>
                  {linked.editorial?.shareQuote && (
                    <button
                      onClick={() =>
                        update({
                          design: {
                            ...b.design,
                            layout: "Pull quote",
                            headline: linked.editorial!.shareQuote!.slice(
                              0,
                              240,
                            ),
                          },
                        })
                      }
                    >
                      Use article quote
                    </button>
                  )}
                </div>
              )}
              <div hidden={mode !== "Design studio"}>
                <DesignStudio key={b.id} brief={b} update={update} />
              </div>
              <div className={s.actions}>
                {error && <p role="alert">{error}</p>}
                {mode === "Brief" && (
                  <p className="text-sm">
                    {draft
                      ? "Opening the linked article preserves your edits. Notes and sources stay private."
                      : "Start an unscheduled draft with the title, series and argument. Notes and sources stay in your private editor panel."}
                  </p>
                )}
                <div className={s.row}>
                  <small aria-live="polite">
                    {busy
                      ? "Saving…"
                      : dirty
                        ? "Unsaved changes"
                        : "Saved privately"}
                  </small>
                  {b.version > 0 && (
                    <button onClick={() => save(true)}>Delete brief</button>
                  )}
                  <button
                    className={s.primary}
                    disabled={!dirty}
                    onClick={() => save()}
                  >
                    Save brief
                  </button>
                  {mode === "Brief" && (
                    <button
                      className={s.primary}
                      disabled={
                        !!draft && (!draft.isDraft || !!draft.publishAt)
                      }
                      onClick={() => save(false, true)}
                    >
                      {draft
                        ? draft.publishAt
                          ? "Scheduled"
                          : !draft.isDraft
                            ? "Published"
                            : "Open draft"
                        : "Create draft"}
                    </button>
                  )}
                </div>
              </div>
            </fieldset>
          ) : mode === "Topic radar" ? (
            <Radar posts={posts} open={open} />
          ) : mode === "Performance" ? (
            <>
              <SocialMetrics />
              <Review />
            </>
          ) : mode === "Calendar" ? (
            <>
              <h3>Editorial calendar</h3>
              <small>
                Planned dates across active briefs. Times and publishing are
                managed separately.
              </small>
              {!dates.length && <p>Add dates to a brief to see it here.</p>}
              {dates.map(({ date, brief, channel }) => (
                <button
                  key={brief.id + channel}
                  className={s.entry}
                  onClick={() => open(brief)}
                >
                  <small>
                    {date} · {channel}
                  </small>
                  {brief.title}
                  <small>{brief.stage}</small>
                </button>
              ))}
            </>
          ) : (
            <>
              <div className={s.row}>
                <input
                  aria-label="Search briefs"
                  placeholder="Search ideas, notes and sources"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <select
                  aria-label="Filter stage"
                  value={stage}
                  onChange={(e) => setStage(e.target.value)}
                >
                  {["All stages", ...stages].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </div>
              {!visible.length && (
                <p>
                  {items.length
                    ? "No matching briefs."
                    : "Save a match observation, or pick a headline from Topic radar to start researching."}
                </p>
              )}
              {visible.map((v) => (
                <button key={v.id} className={s.entry} onClick={() => open(v)}>
                  <small>{v.series}</small>
                  {v.title}
                  <small>{v.stage}</small>
                </button>
              ))}
            </>
          )}
        </>
      )}
    </section>
  );
}
