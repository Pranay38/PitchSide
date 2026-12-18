import {
  editionError,
  outcomes,
  series,
  topics,
  type Edition,
} from "../../lib/newsroom";

type Props = {
  value: Edition;
  change: (e: Edition) => void;
  checks: Record<string, boolean>;
  seriesName: string;
  setSeriesName: (name: string) => void;
};
const input =
  "mt-1 block w-full rounded-lg border border-border bg-background p-2 text-sm";
export function EditionPanel({
  value,
  change,
  checks,
  seriesName,
  setSeriesName,
}: Props) {
  function field(key: keyof Edition, label: string, type = "text") {
    return (
      <label className="block">
        {label}
        <input
          className={input}
          type={type}
          value={value[key] || ""}
          onChange={(e) =>
            change({ ...value, [key]: e.target.value.trimStart() })
          }
        />
      </label>
    );
  }
  const error = editionError(value);
  return (
    <details className="rounded-xl border border-border bg-card p-4 text-sm">
      <summary className="cursor-pointer font-bold">
        Publication checklist · {Object.values(checks).filter(Boolean).length}/
        {Object.keys(checks).length}
      </summary>
      <div className="mt-4 space-y-4">
        <ul>
          {Object.entries(checks).map(([k, ok]) => (
            <li key={k}>
              {ok ? "✓" : "○"} {k}
            </li>
          ))}
        </ul>
        <p>
          These are reminders. Check the claims, source links, image rights and
          phone preview yourself before publishing.
        </p>
        <label>
          Series
          <input
            className={input}
            list="edition-series"
            value={seriesName}
            onChange={(e) => setSeriesName(e.target.value)}
          />
        </label>
        <datalist id="edition-series">
          {series.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </datalist>
        <label>
          Subject
          <select
            className={input}
            value={value.topic || ""}
            onChange={(e) => change({ ...value, topic: e.target.value })}
          >
            <option value="">Detect from article</option>
            {topics.map((t) => (
              <option value={t.key} key={t.key}>
                {t.title}
              </option>
            ))}
          </select>
        </label>
        <h3 className="font-bold">Channel links</h3>
        <p>
          Paste published links only. Saving here never posts to another
          channel.
        </p>
        {field("reel", "Instagram Reel URL", "url")}
        {field("reelDate", "Reel publication date", "date")}
        {field("x", "X post URL", "url")}
        {field("substack", "Substack post URL", "url")}
        {field("correction", "Public correction or update")}
        <h3 className="font-bold">The Receipts</h3>
        <p>
          These predictions and review notes are public when the article is
          published.
        </p>
        {field("prediction", "Prediction")}
        {field("reviewDate", "Review date", "date")}
        <label>
          Outcome
          <select
            className={input}
            value={value.outcome || "Pending"}
            onChange={(e) =>
              change({
                ...value,
                outcome: e.target.value as Edition["outcome"],
              })
            }
          >
            {outcomes.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        {field("explanation", "What happened and why?")}
        {error && (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        )}
      </div>
    </details>
  );
}
