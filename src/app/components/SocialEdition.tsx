import Link from "next/link";
import { getPublishedPostsServer } from "@/lib/server-data";
import { articlePath, channelUrl } from "../lib/newsroom";
import { publishedPosts } from "../lib/matchdayContent";
import type { BlogPost } from "../data/posts";
import AeroHero from "./ui/aero-hero";
import { Header } from "./Header";

export default async function SocialEdition({
  source,
}: {
  source: "instagram" | "x";
}) {
  const instagram = source === "instagram";
  const posts = publishedPosts((await getPublishedPostsServer()) as BlogPost[]);
  const reelTime = (p: BlogPost) =>
    Date.parse(p.edition?.reelDate || p.publishAt || p.date) || 0;
  const social = (p: BlogPost) =>
    channelUrl(
      instagram ? p.edition?.reel : p.edition?.x,
      instagram ? "reel" : "x",
    );
  const linked = posts.filter(social);
  if (instagram) linked.sort((a, b) => reelTime(b) - reelTime(a));
  const [lead, ...rest] = linked.length ? linked : posts.slice(0, 6);
  function byline(p: BlogPost) {
    const url = social(p);
    const date = new Date(p.publishAt || p.date);
    return (
      <small>
        {Number.isFinite(date.getTime()) &&
          date.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Kolkata",
          })}
        {p.readTime && " · " + p.readTime}
        {url && (
          <>
            {" "}
            ·{" "}
            <a className="underline underline-offset-4" href={url}>
              {instagram ? "Watch Reel" : "View on X"}
            </a>
          </>
        )}
      </small>
    );
  }
  const label = (p: BlogPost) =>
    p.seriesName ||
    (p.club !== "General" && p.club) ||
    p.tags?.[0] ||
    p.category;
  return (
    <div className="page-atmosphere min-h-screen">
      <Header />
      <main className="pb-32">
        <div className="mx-auto flex max-w-7xl justify-between gap-3 px-4 pt-6 text-sm font-semibold sm:px-6">
          <span>
            {linked.length
              ? instagram
                ? "Behind the Reels"
                : "On X"
              : "Latest articles"}
          </span>
          <a
            className="underline underline-offset-4"
            href={
              instagram
                ? "https://www.instagram.com/thetouchlinedribble/"
                : "https://x.com/TouchlineDribbl"
            }
          >
            {instagram ? "@thetouchlinedribble" : "@TouchlineDribbl"} ↗
          </a>
        </div>
        {lead ? (
          <AeroHero post={lead} href={articlePath(lead, source)} />
        ) : (
          <p className="mx-auto max-w-7xl px-6 py-8">
            We couldn’t load the articles. Try the archive or open our profile
            above.
          </p>
        )}
        <div className="mx-auto max-w-3xl px-5 pt-6">
          {lead && social(lead) && (
            <a
              className="mb-5 inline-block font-semibold underline"
              href={social(lead)}
            >
              {instagram ? "Watch the Reel" : "Join the discussion on X"} ↗
            </a>
          )}
          {rest.map((p) => (
            <section
              key={p.id}
              className="flex items-center justify-between gap-4 border-t border-border py-6"
            >
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {label(p)}
                </span>
                <h2 className="my-2 font-newsreader text-2xl font-bold leading-tight sm:text-3xl">
                  <Link
                    className="hover:underline"
                    href={articlePath(p, source)}
                  >
                    {p.title}
                  </Link>
                </h2>
                {byline(p)}
              </div>
              {p.coverImage && (
                <Link
                  href={articlePath(p, source)}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <img
                    loading="lazy"
                    src={p.coverImage}
                    className="size-24 rounded-lg object-cover sm:h-28 sm:w-44"
                    alt=""
                  />
                </Link>
              )}
            </section>
          ))}
          <nav className="flex flex-wrap justify-between gap-4 border-t border-border py-6 font-semibold">
            <Link href="/archive">All articles →</Link>
            <Link
              href={
                "/subscribe?utm_source=" +
                source +
                "&utm_medium=social&utm_campaign=bio"
              }
            >
              Get The Weekly Whistle →
            </Link>
          </nav>
        </div>
      </main>
    </div>
  );
}
