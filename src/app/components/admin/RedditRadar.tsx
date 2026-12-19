import { useState } from "react";
import { useDebateFeed } from "./useDebateFeed";
import {
  subs,
  threadLink,
  rankThreads,
  related,
  type Thread,
} from "../../lib/redditRadar";
import { newBrief, type Brief } from "../../lib/desk";
import type { BlogPost } from "../../data/posts";
import { publishedPosts } from "../../lib/matchdayContent";
import s from "./Desk.module.css";
export function RedditRadar({
  items,
  posts,
  open,
}: {
  items: Brief[];
  posts: BlogPost[];
  open: (b: Brief) => void;
}) {
  const { panel, rows, busy, notice, setup, paused, pause, refresh, limited } =
    useDebateFeed();
  const [manual, add] = useState<Thread[]>([]),
    [view, sort] = useState("Trending"),
    [query, search] = useState(""),
    [sub, select] = useState("All"),
    [error, warn] = useState("");
  const all = rankThreads([...manual, ...rows], "Newest", Date.now());
  const archive = publishedPosts(posts);
  const visible = rankThreads(all, view, Date.now()).filter(
    (t) =>
      (sub === "All" || sub === t.sub) &&
      t.title.toLowerCase().includes(query.toLowerCase().trim()),
  );
  return (
    <div ref={panel} className={s.stack}>
      <div className={s.row}>
        <h3>Reddit debate radar</h3>
        {!setup && (
          <button onClick={() => pause(!paused)}>
            {paused ? "Resume automatic checks" : "Pause automatic checks"}
          </button>
        )}
        <button disabled={busy || limited} onClick={refresh}>
          {busy ? "Checking Reddit…" : "Refresh Reddit"}
        </button>
      </div>
      <small>
        Trending weighs comments and score against age. Split votes flags 25–75%
        upvotes with at least five comments. Check the replies before drawing
        conclusions.
      </small>
      <div role="status">{notice}</div>
      {setup ? (
        <details>
          <summary>How to enable free access</summary>
          <p>
            Ask Reddit whether this editorial use qualifies for free read-only
            access.{" "}
            <a
              href="https://support.reddithelp.com/hc/en-us/articles/42728983564564-Responsible-Builder-Policy"
              target="_blank"
              rel="noreferrer"
            >
              Read the approval requirements ↗
            </a>
          </p>
          <p>
            Once approved, configure the app ID, secret and user agent on the
            server. Never paste credentials into a brief.
          </p>
        </details>
      ) : (
        <small>
          {paused
            ? "Automatic checks paused."
            : "Checks hot and new posts on opening and every 15 minutes while this tab is active."}
        </small>
      )}
      <div className={s.tabs}>
        {subs.map((v) => (
          <a
            key={v}
            target="_blank"
            rel="noreferrer"
            href={"https://www.reddit.com/r/" + v + "/hot/"}
          >
            r/{v} ↗
          </a>
        ))}
      </div>
      <form
        className={s.stack}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const link = threadLink(String(data.get("link"))),
            title = String(data.get("title")).trim();
          if (!link || !title) {
            warn(
              "Use a full https://www.reddit.com/r/…/comments/… link from a listed community and add a debate title.",
            );
            return;
          }
          if (!all.some((t) => t.url === link.url))
            add((prev) => [
              {
                ...link,
                title,
                time: Date.now(),
                comments: null,
                score: null,
                ratio: null,
              },
              ...prev,
            ]);
          sort("Newest");
          select("All");
          search("");
          warn("");
          e.currentTarget.reset();
        }}
      >
        <div className={s.grid}>
          <label>
            Reddit thread URL
            <input required name="link" type="url" />
          </label>
          <label>
            Debate in your words
            <input name="title" required maxLength={240} />
          </label>
        </div>
        <button>Add to this session</button>
        <small>
          Import several threads to compare fanbases. Save a brief to keep a
          lead.
        </small>
        {error && <span role="alert">{error}</span>}
      </form>
      <div className={s.grid}>
        <input
          aria-label="Search discussions"
          placeholder="Search discussions"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Community"
          value={sub}
          onChange={(e) => select(e.target.value)}
        >
          {["All", ...subs].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <select
          aria-label="Ranking"
          value={view}
          onChange={(e) => sort(e.target.value)}
        >
          {["Trending", "Newest", "Split votes", "Early discussions"].map(
            (v) => (
              <option key={v}>{v}</option>
            ),
          )}
        </select>
      </div>
      {!visible.length && !busy && (
        <p>
          {setup
            ? "Add a discussion link from a community above."
            : "No matching threads. Try a different filter or import a link."}
        </p>
      )}
      {visible.map((t) => {
        const prior = items.find((b) =>
          b.sources.split("\n").some((l) => threadLink(l)?.url === t.url),
        );
        const other = all
          .filter((x) => x.sub !== t.sub && related(x.title, t.title))
          .slice(0, 4);
        const matches = archive
          .filter((p) => related(t.title, p.title))
          .slice(0, 3);
        const angle = /transfer|signing|loan|fee/i.test(t.title)
          ? "Which minutes would the signing take, and from whom? Compare the cost with the best in-house option."
          : /manager|coach|sack/i.test(t.title)
            ? "Which recurring problem survives a change of manager? Check the same fixtures under both coaches."
            : "Which match best supports this argument? Find a second game where the same claim falls apart.";
        return (
          <article key={t.url} className="border-t border-border py-4">
            <small>
              r/{t.sub} ·{" "}
              {t.comments === null
                ? "Manual import"
                : t.comments +
                  " comments · " +
                  t.score +
                  " points · " +
                  new Date(t.time).toLocaleString()}
            </small>
            <h3>
              <a href={t.url} target="_blank" rel="noreferrer">
                {t.title} ↗
              </a>
            </h3>
            <p>{angle}</p>
            {other.map((x) => (
              <p key={x.url}>
                Also on{" "}
                <a href={x.url} target="_blank" rel="noreferrer">
                  r/{x.sub} · {x.title}
                </a>
              </p>
            ))}
            {matches.map((p) => (
              <p key={p.id}>
                Possible overlap ·{" "}
                <a href={"/post/" + encodeURIComponent(p.slug || p.id)}>
                  {p.title}
                </a>
              </p>
            ))}
            <button
              onClick={() =>
                open(
                  prior || {
                    ...newBrief(
                      t.title.slice(0, 240),
                      [t, ...other].map((x) => x.url).join("\n"),
                    ),
                    stage: "Research",
                    notes:
                      angle +
                      "\nVerify claims against primary sources before writing.",
                  },
                )
              }
            >
              {prior ? "Open saved brief" : "Create brief"}
            </button>
          </article>
        );
      })}
    </div>
  );
}
