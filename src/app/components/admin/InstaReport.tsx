import type { Metric } from "../../lib/socialMetrics";
import { totals } from "../../lib/socialMetrics";
import s from "./Desk.module.css";
export function InstaReport({ rows }: { rows: Metric[] }) {
  const insta = rows.filter((r) => r.channel === "Instagram");
  const rate = (n: number, v: number) =>
    v ? ((1000 * n) / v).toFixed(1) : "—";
  const views = insta.reduce((n, x) => n + x.views, 0),
    follows = insta.reduce((n, x) => n + x.follows, 0);
  const breakdown = (field: "format" | "hook" | "topic") =>
    totals(insta.map((x) => ({ ...x, topic: x[field] || "Unlabelled" }))).sort(
      (a, b) =>
        (b.views ? b.follows / b.views : -1) -
        (a.views ? a.follows / a.views : -1),
    );
  return (
    <section>
      <h3>Instagram growth</h3>
      {!insta.length ? (
        <p>
          Record Instagram post insights to compare topics, formats and opening
          hooks.
        </p>
      ) : (
        <>
          <p>
            {follows} new follows · {views.toLocaleString()} views ·{" "}
            {rate(follows, views)} follows per 1,000 views
          </p>
          <div className={s.grid}>
            {(["format", "hook", "topic"] as const).map((k) => (
              <div key={k}>
                <strong>By {k}</strong>
                {breakdown(k).map((r) => (
                  <div key={r.topic} className="border-t border-border py-3">
                    <b>{r.topic}</b>
                    <br />
                    <small>
                      {r.posts} posts · {r.follows} follows ·{" "}
                      {rate(r.follows, r.views)} per 1k views
                      <br />
                      {r.saves} saves · {r.shares} shares
                    </small>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <small>
            Post insights entered by hand. Rates use total views, not unique
            reach. A dash means zero views.
          </small>
        </>
      )}
    </section>
  );
}
