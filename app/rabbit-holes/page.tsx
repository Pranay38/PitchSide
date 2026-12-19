import { Header } from "@/app/components/Header";
import { Footer } from "@/app/components/Footer";
import { getPublishedPostsServer } from "@/lib/server-data";
import type { BlogPost } from "@/app/data/posts";
import { pathsFor } from "@/app/lib/readingPaths";
import Link from "next/link";
export const metadata = {
  title: "Football rabbit holes",
  alternates: { canonical: "https://www.thetouchlinedribble.in/rabbit-holes" },
};
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; q?: string }>;
}) {
  const { topic, q } = await searchParams;
  const groups = pathsFor((await getPublishedPostsServer()) as BlogPost[]);
  const shown = groups.filter(
    (g) => !q || g.label.toLowerCase().includes(String(q).trim().toLowerCase()),
  );
  const active = shown.find((g) => g.label === topic) || shown[0];
  const href = (label: string) =>
    "/rabbit-holes?topic=" + encodeURIComponent(label);
  return (
    <>
      <Header />
      <main className="max-w-4xl mx-auto px-5 py-12">
        <Link href="/daily" className="underline font-bold">
          Daily challenge
        </Link>{" "}
        ·{" "}
        <Link href="/blind" className="underline font-bold">
          Blind pick
        </Link>
        <h1 className="font-newsreader text-5xl mt-8 font-bold">
          Football rabbit holes
        </h1>
        <p className="my-4">
          Start with a club, player or idea. Follow a connection to change the
          subject.
        </p>
        <form className="flex gap-2 mb-5">
          <input
            type="search"
            aria-label="Search topics"
            placeholder="Search topics"
            defaultValue={q}
            name="q"
            className="bg-background border border-border rounded-lg p-3 min-w-0"
          />
          <button className="font-bold">Search</button>
        </form>
        <div className="grid gap-8 md:grid-cols-[1fr_2fr]">
          <nav
            aria-label="Reading paths"
            className="max-h-52 md:max-h-[65vh] overflow-auto"
          >
            {shown.map((g) => (
              <Link
                key={g.label}
                href={href(g.label)}
                aria-current={active === g ? "page" : undefined}
                className={
                  "block py-2 px-3 rounded-lg break-words " +
                  (active === g ? "bg-[#07392e] text-white" : "")
                }
              >
                {g.label} · {g.articles.length}
              </Link>
            ))}
          </nav>
          {active ? (
            <section>
              <h2 className="text-3xl font-bold font-newsreader">
                {active.label}
              </h2>
              {active.articles.map((a, i) => (
                <article key={a.url} className="py-6 border-b border-border">
                  <small>
                    {String(i + 1).padStart(2, "0")} / {a.date}
                  </small>
                  <h3 className="my-2 text-2xl font-bold font-newsreader">
                    <Link href={a.url}>{a.title}</Link>
                  </h3>
                  <div className="flex gap-4 flex-wrap">
                    {groups
                      .filter(
                        (g) =>
                          g !== active &&
                          g.articles.some((x) => x.url === a.url),
                      )
                      .slice(0, 3)
                      .map((g) => (
                        <Link
                          key={g.label}
                          href={href(g.label)}
                          className="underline text-sm"
                        >
                          {g.label} →
                        </Link>
                      ))}
                  </div>
                </article>
              ))}
              <Link
                href="/subscribe"
                className="block font-bold my-8 underline"
              >
                Get The Weekly Whistle →
              </Link>
            </section>
          ) : (
            <p>
              No matching paths yet.{" "}
              <Link className="underline" href="/archive">
                Browse all articles
              </Link>
            </p>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
