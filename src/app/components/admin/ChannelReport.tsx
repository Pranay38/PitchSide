import { useState } from "react";
import { toast } from "sonner";
type Counts = {
  reads: number;
  ends: number;
  seconds: number;
  returns: number;
  subscriptions: number;
};
export type ChannelRow = Counts & {
  source: string;
  postId: string;
  title: string;
};
const empty = { reads: 0, ends: 0, seconds: 0, returns: 0, subscriptions: 0 };
export function ChannelReport({ rows }: { rows: ChannelRow[] }) {
  const [selected, setSelected] = useState("instagram");
  const [values, setValues] = useState<Record<string, string>>(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("ttd_social_totals") || "{}") || {}
      );
    } catch {
      return {};
    }
  });
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="font-headline text-2xl font-bold">Instagram vs X</h2>
      <p className="my-2 text-sm text-muted-foreground">
        Last 30 days of tagged website activity. Enter follower totals for the
        same period from each platform. These figures stay in this browser.
      </p>
      <div className="my-5 grid gap-5 md:grid-cols-2">
        {["instagram", "x"].map((key) => {
          const stats = rows
            .filter((r) => r.source === key)
            .reduce(
              (sum, r) => ({
                reads: sum.reads + r.reads,
                ends: sum.ends + r.ends,
                seconds: sum.seconds + r.seconds,
                returns: sum.returns + r.returns,
                subscriptions: sum.subscriptions + r.subscriptions,
              }),
              empty,
            );
          const start = values[key + "start"],
            end = values[key + "end"];
          return (
            <div
              key={key}
              className="min-w-0 rounded-lg border border-border p-4"
            >
              <h3 className="text-lg font-bold">
                {key === "x" ? "X" : "Instagram"}
              </h3>
              <div className="my-3 grid grid-cols-2 gap-2">
                {["start", "end"].map((k) => (
                  <label key={k} className="text-sm">
                    {k === "start"
                      ? "Followers 30 days ago"
                      : "Followers today"}
                    <input
                      className="mt-1 w-full rounded border bg-background p-2"
                      inputMode="numeric"
                      value={values[key + k] || ""}
                      onChange={(e) => {
                        if (!/^\d{0,10}$/.test(e.target.value)) return;
                        const updated = {
                          ...values,
                          [key + k]: e.target.value,
                          [key + "date"]: new Date().toLocaleDateString(
                            "en-GB",
                          ),
                        };
                        setValues(updated);
                        try {
                          localStorage.setItem(
                            "ttd_social_totals",
                            JSON.stringify(updated),
                          );
                        } catch {
                          toast.error("Browser storage unavailable");
                        }
                      }}
                    />
                  </label>
                ))}
              </div>
              <p className="font-semibold">
                Net followers {start && end ? Number(end) - Number(start) : "—"}
              </p>
              {values[key + "date"] && (
                <small>Updated {values[key + "date"]}</small>
              )}
              <dl className="mt-4 text-sm">
                {Object.entries({
                  "Article reads": stats.reads,
                  "Reached the end": stats.ends,
                  "Second articles": stats.seconds,
                  "Returns within 7 days": stats.returns,
                  "New subscriptions": stats.subscriptions,
                }).map(([label, n]) => (
                  <div
                    key={label}
                    className="flex justify-between border-t border-border py-2"
                  >
                    <dt>{label}</dt>
                    <dd>{n}</dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })}
      </div>
      <p className="mb-4 text-xs text-muted-foreground">
        A read requires consent and 15 seconds on a visible article. Counted
        once per article per tab session, with a 30-minute inactivity cutoff.
        Returns credit the previous read’s source after 24 hours to 7 days.
        Counts represent events, not unique people.
      </p>
      <label>
        Article breakdown{" "}
        <select
          className="rounded border bg-background p-2"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="instagram">Instagram</option>
          <option value="x">X</option>
          <option value="substack">Substack</option>
        </select>
      </label>
      <div className="mt-3 overflow-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              <th>Story</th>
              <th>Reads</th>
              <th>Ends</th>
              <th>Signups</th>
            </tr>
          </thead>
          <tbody>
            {rows
              .filter((r) => r.source === selected)
              .map((r) => (
                <tr className="border-t border-border" key={r.postId}>
                  <td className="py-3 pr-3">{r.title}</td>
                  <td>{r.reads}</td>
                  <td>{r.ends}</td>
                  <td>{r.subscriptions}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      {!rows.some((r) => r.source === selected) && (
        <p className="mt-3 text-sm">
          No tracked activity yet. Use the links in Posts → Distribution desk.
        </p>
      )}
    </section>
  );
}
