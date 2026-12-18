import { useEffect, useState } from "react";
import { safeLink, type Brief } from "../../lib/desk";

export function BriefResearch({
  postId,
  content,
}: {
  postId: string;
  content: string;
}) {
  const [brief, setBrief] = useState<Brief | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    setBrief(null);
    fetch("/api/newsroom?brief=" + encodeURIComponent(postId.slice(5)), {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(({ item }) => {
        if (!controller.signal.aborted) setBrief(item);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [postId, attempt]);
  if (failed)
    return (
      <button type="button" onClick={() => setAttempt((v) => v + 1)}>
        Retry loading private notes
      </button>
    );
  if (!brief) return null;
  const links = new Set(
    Array.from(content.matchAll(/\bhref\s*=\s*["']([^"']+)["']/gi), (match) =>
      match[1].replaceAll("&amp;", "&"),
    ),
  );
  const sources = [
    ...new Set(
      brief.sources
        .split("\n")
        .map((v) => v.trim())
        .filter(safeLink),
    ),
  ];
  return (
    <details
      open
      className="rounded-xl border border-border bg-card p-4 text-sm [overflow-wrap:anywhere]"
    >
      <summary className="cursor-pointer font-bold">
        Private newsroom brief
      </summary>
      <p className="my-2 text-muted-foreground">
        Only visible in the editor. These notes and links stay out of the
        published article.
      </p>
      {brief.angle && (
        <>
          <h4 className="font-semibold">Original argument</h4>
          <p className="mb-3 whitespace-pre-wrap">{brief.angle}</p>
        </>
      )}
      {brief.notes && (
        <>
          <h4 className="font-semibold">Research notebook</h4>
          <p className="mb-3 whitespace-pre-wrap">{brief.notes}</p>
        </>
      )}
      {sources.length > 0 && (
        <>
          <h4 className="font-semibold">Sources</h4>
          <ul>
            {sources.map((url) => (
              <li key={url} className="mt-2">
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={url}
                  className="underline"
                >
                  {url}
                </a>
                <small className="block text-muted-foreground">
                  {links.has(url)
                    ? "Linked in article"
                    : "Not linked in article"}
                </small>
              </li>
            ))}
          </ul>
        </>
      )}
    </details>
  );
}
