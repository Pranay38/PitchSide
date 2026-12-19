import { useEffect, useState } from "react";
import { InstaReport } from "./InstaReport";
import { totals, type Metric } from "../../lib/socialMetrics";
import s from "./Desk.module.css";
const blank = (): Metric => ({
  id: crypto.randomUUID(),
  date: new Date().toLocaleDateString("sv-SE"),
  label: "",
  channel: "Instagram",
  topic: "",
  views: 0,
  follows: 0,
  shares: 0,
  saves: 0,
});
export function SocialMetrics() {
  const [rows, setRows] = useState<Metric[]>([]),
    [entry, setEntry] = useState<Metric | null>(null),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false),
    [period, setPeriod] = useState("All time");
  async function sync(method = "GET", item?: Metric) {
    setBusy(true);
    try {
      const res = await fetch("/api/newsroom?action=metrics", {
        method,
        cache: "no-store",
        headers: { "Content-Type": "application/json", "x-csrf-token": "1" },
        body: item ? JSON.stringify(item) : undefined,
      });
      if (!res.ok) throw new Error();
      setRows((await res.json()).rows);
      setEntry(null);
      setStatus(method === "GET" ? "" : "Saved privately");
    } catch {
      setStatus("Unable to sync. Check your fields and retry.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void sync();
  }, []);
  const visible = rows.filter(
    (m) =>
      period === "All time" || Date.parse(m.date) >= Date.now() - 30 * 86400000,
  );
  return (
    <section className="mb-8">
      <div className={s.row}>
        <h3>Which topics earn follows?</h3>
        <button disabled={busy || !!entry} onClick={() => setEntry(blank())}>
          Record a post
        </button>
      </div>
      <p>
        Enter the figures reported for each post. Use the same window each time,
        such as seven days after posting. Edit a row to refresh its totals.
      </p>
      <div role="status">{status}</div>
      {entry && (
        <form
          className={s.stack}
          onSubmit={(e) => {
            e.preventDefault();
            void sync("POST", entry);
          }}
        >
          <div className={s.grid}>
            <label>
              Channel
              <select
                value={entry.channel}
                onChange={(e) =>
                  setEntry({
                    ...entry,
                    channel: e.target.value as Metric["channel"],
                  })
                }
              >
                <option>Instagram</option>
                <option>X</option>
              </select>
            </label>
            <label>
              Posted on
              <input
                required
                type="date"
                max={new Date().toLocaleDateString("sv-SE")}
                value={entry.date}
                onChange={(e) => setEntry({ ...entry, date: e.target.value })}
              />
            </label>
            <label>
              Post name
              <input
                required
                maxLength={180}
                value={entry.label}
                onChange={(e) => setEntry({ ...entry, label: e.target.value })}
              />
            </label>
            <label>
              Topic
              <input
                required
                maxLength={100}
                value={entry.topic}
                onChange={(e) => setEntry({ ...entry, topic: e.target.value })}
              />
            </label>
            {entry.channel === "Instagram" && (
              <>
                <label>
                  Format
                  <select
                    value={entry.format || ""}
                    onChange={(e) =>
                      setEntry({ ...entry, format: e.target.value })
                    }
                  >
                    <option value="">Unlabelled</option>
                    <option>Reel</option>
                    <option>Story</option>
                    <option>Feed post</option>
                    <option>Live</option>
                  </select>
                </label>
                <label>
                  Opening hook
                  <input
                    maxLength={120}
                    placeholder="e.g. Blind pick"
                    value={entry.hook || ""}
                    onChange={(e) =>
                      setEntry({ ...entry, hook: e.target.value })
                    }
                  />
                </label>
              </>
            )}
            {(["follows", "views", "shares", "saves"] as const).map((k) => (
              <label key={k}>
                {k === "follows"
                  ? "New follows"
                  : k[0].toUpperCase() + k.slice(1)}
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={entry[k]}
                  onChange={(e) =>
                    setEntry({ ...entry, [k]: Number(e.target.value) })
                  }
                />
              </label>
            ))}
          </div>
          <div className={s.row}>
            <button type="button" onClick={() => setEntry(null)}>
              Cancel
            </button>
            <button disabled={busy} className={s.primary}>
              Save results
            </button>
          </div>
        </form>
      )}
      <InstaReport rows={visible} />
      {rows.length > 0 && (
        <>
          <select
            aria-label="Performance period"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option>All time</option>
            <option>Last 30 days</option>
          </select>
          <div className="overflow-auto">
            <table className="text-sm text-left w-full my-5">
              <thead>
                <tr>
                  {[
                    "Topic",
                    "Platform",
                    "Posts",
                    "Follows",
                    "Views",
                    "Follows / 1k views",
                    "Shares",
                    "Saves",
                  ].map((k) => (
                    <th key={k} className="px-2">
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {totals(visible).map((r) => (
                  <tr
                    className="border-t border-border"
                    key={r.topic + r.channel}
                  >
                    {[
                      r.topic,
                      r.channel,
                      r.posts,
                      r.follows,
                      r.views,
                      r.views ? ((1000 * r.follows) / r.views).toFixed(2) : "—",
                      r.shares,
                      r.saves,
                    ].map((v, i) => (
                      <td className="px-2 py-3" key={i}>
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <details>
            <summary>Recorded posts ({visible.length})</summary>
            {visible.map((m) => (
              <div key={m.id} className={s.row}>
                <span>
                  {m.date} · {m.channel} · {m.label}
                </span>
                <button disabled={busy || !!entry} onClick={() => setEntry(m)}>
                  Edit
                </button>
                <button
                  disabled={busy || !!entry}
                  onClick={() => {
                    if (confirm("Remove this entry from the report?"))
                      void sync("DELETE", m);
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
          </details>
        </>
      )}
    </section>
  );
}
