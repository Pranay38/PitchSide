import { useState } from "react";
import type { BlogPost } from "../../data/posts";
import {
  publishedPosts,
  isOpinion,
  isExplainer,
} from "../../lib/matchdayContent";
import { whistle } from "../../lib/readingPaths";
import s from "./Desk.module.css";
export function Whistle({
  posts,
  apply,
}: {
  posts: BlogPost[];
  apply: (subject: string, content: string) => void;
}) {
  const list = publishedPosts(posts);
  const [lead, first] = useState(""),
    [lesson, second] = useState(""),
    [note, write] = useState(""),
    [message, status] = useState("");
  const a = list.find((p) => p.id === lead),
    b = list.find((p) => p.id === lesson);
  return (
    <div className={s.desk}>
      <h3>The Weekly Whistle</h3>
      <p>
        One argument and one lesson from published articles. Review the issue
        before sending.
      </p>
      <div className={s.stack}>
        {[isOpinion, isExplainer].map((match, i) => (
          <label key={i}>
            {i ? "One thing to learn" : "The argument"}
            <select
              value={i ? lesson : lead}
              onChange={(e) => (i ? second : first)(e.target.value)}
            >
              <option value="">Select an article</option>
              {[...list]
                .sort((x, y) => Number(match(y)) - Number(match(x)))
                .map((p) => (
                  <option
                    key={p.id}
                    disabled={p.id === (i ? lead : lesson)}
                    value={p.id}
                  >
                    {match(p) ? "★ " : ""}
                    {p.title}
                  </option>
                ))}
            </select>
          </label>
        ))}
        <label>
          Opening note
          <textarea
            maxLength={1600}
            value={note}
            onChange={(e) => write(e.target.value)}
          />
        </label>
        {a && b && a.id !== b.id && (
          <>
            <article className="border-l-4 border-emerald-700 px-5">
              <strong>The Weekly Whistle</strong>
              <p className="whitespace-pre-wrap">{note}</p>
              {[a, b].map((p) => (
                <div key={p.id}>
                  <b>{p.title}</b>
                  <p>{p.excerpt}</p>
                </div>
              ))}
            </article>
            <div className={s.row}>
              <button
                disabled={!note.trim()}
                onClick={() => {
                  const issue = whistle(a, b, note);
                  apply(issue.subject, issue.content);
                }}
              >
                Load into composer
              </button>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      whistle(a, b, note).content,
                    );
                    status("HTML copied");
                  } catch {
                    status(
                      "Clipboard unavailable. Load the composer and copy from there.",
                    );
                  }
                }}
              >
                Copy issue HTML
              </button>
            </div>
          </>
        )}
        <span role="status">{message}</span>
      </div>
    </div>
  );
}
