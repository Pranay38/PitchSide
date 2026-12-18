import { useState } from "react";
import { toast } from "sonner";
import type { BlogPost } from "../../data/posts";
import {
  articlePath,
  channelUrl,
  reviewDue,
} from "../../lib/newsroom";
import { PUBLICATION_URL } from "../../lib/publication";
import { publishedPosts } from "../../lib/matchdayContent";

const channels = ["instagram", "x", "substack"] as const;
async function copy(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success("Tracked link copied");
  } catch {
    window.prompt("Copy the tracked link", value);
  }
}
export function ChannelDesk({
  posts,
  edit,
}: {
  posts: BlogPost[];
  edit: (p: BlogPost) => void;
}) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const now = Date.now(),
    today = new Date(now).toISOString().slice(0, 10);
  const live = new Set(publishedPosts(posts).map((p) => p.id));
  const items = posts.filter((p) => {
    if (!p.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === "all") return true;
    if (filter === "due") return reviewDue(p, today);
    if (filter === "refresh")
      return (
        live.has(p.id) &&
        Date.parse(p.updatedAt || p.publishAt || p.date) < now - 90 * 86400000
      );
    if (filter === "drafts") return p.isDraft;
    if (filter === "scheduled")
      return !live.has(p.id) && !p.isDraft && !!p.publishAt;
    return (
      live.has(p.id) &&
      !channelUrl(
        filter === "instagram" ? p.edition?.reel : p.edition?.x,
        filter === "instagram" ? "reel" : "x",
      )
    );
  });
  return (
    <details className="mb-6 rounded-xl border border-border bg-card p-4">
      <summary className="cursor-pointer font-headline text-xl font-bold">
        Distribution desk
      </summary>
      <div className="my-4 flex flex-wrap gap-4 text-sm">
        {["instagram", "x"].map((key) => (
          <button
            key={key}
            className="underline"
            onClick={() =>
              copy(
                PUBLICATION_URL +
                  "/" +
                  key +
                  "?utm_source=" +
                  key +
                  "&utm_medium=social&utm_campaign=bio",
              )
            }
          >
            Copy {key === "x" ? "X" : "Instagram"} bio link
          </button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Use a bio link for the latest stories or copy a direct link for one
        article. Channel status reflects the public links you enter in the
        editor.
      </p>
      <div className="my-4 flex flex-wrap gap-3">
        <input
          aria-label="Search distribution desk"
          placeholder="Find a story"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded border bg-background p-2"
        />
        <select
          aria-label="Distribution filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded border bg-background p-2"
        >
          <option value="all">All articles</option>
          <option value="drafts">Drafts</option>
          <option value="scheduled">Scheduled</option>
          <option value="instagram">No Reel linked</option>
          <option value="x">No X post linked</option>
          <option value="due">Predictions due</option>
          <option value="refresh">Review articles over 90 days old</option>
        </select>
      </div>
      <div className="max-h-96 overflow-auto divide-y divide-border">
        {!items.length && <p>No articles match this filter.</p>}
        {items.map((p) => (
          <div key={p.id} className="py-4 text-sm">
            <button
              className="text-left font-semibold underline"
              onClick={() => edit(p)}
            >
              {p.title}
            </button>
            <div className="mt-1">
              {live.has(p.id) ? "Published" : p.isDraft ? "Draft" : "Scheduled"}{" "}
              · {p.publishAt || p.date}
            </div>
            {live.has(p.id) && (
              <div className="mt-3 flex flex-wrap gap-4">
                {channels.map((key) => {
                  const field = key === "instagram" ? "reel" : key;
                  const url = channelUrl(p.edition?.[field], field);
                  return (
                    <div key={key} className="border-l-2 border-primary pl-3">
                      <strong>
                        {key === "x"
                          ? "X"
                          : key === "instagram"
                            ? "Instagram"
                            : "Substack"}
                      </strong>{" "}
                      ·{" "}
                      {url ? (
                        <a
                          className="underline"
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Linked ↗
                        </a>
                      ) : (
                        "Unlinked"
                      )}
                      <button
                        className="block underline"
                        onClick={() =>
                          copy(PUBLICATION_URL + articlePath(p, key))
                        }
                      >
                        Copy article link
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </details>
  );
}
