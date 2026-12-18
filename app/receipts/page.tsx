import Link from "next/link";
import { Header } from "@/app/components/Header";
import { Footer } from "@/app/components/Footer";
import { getPublishedPostsServer } from "@/lib/server-data";
import { publishedPosts } from "@/app/lib/matchdayContent";
import { publicPrediction, articlePath } from "@/app/lib/newsroom";
import type { BlogPost } from "@/app/data/posts";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "The Receipts | Football predictions revisited",
  alternates: { canonical: "https://www.thetouchlinedribble.in/receipts" },
};
export default async function Receipts() {
  const posts = publishedPosts(
    (await getPublishedPostsServer()) as BlogPost[],
  ).filter((p) => publicPrediction(p.edition));
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-5 py-16">
        <h1 className="font-newsreader text-5xl font-bold">The Receipts</h1>
        <p className="my-5">
          Our football predictions, when we made them and what we got wrong.
        </p>
        {posts.length === 0 && (
          <Link className="underline" href="/archive?kind=opinion">
            No predictions on record yet. Read our opinions →
          </Link>
        )}
        {posts.map((p) => (
          <article key={p.id} className="border-t border-border py-7">
            <strong className="text-sm">
              {p.edition?.outcome || "Pending"} · Review date{" "}
              {p.edition?.reviewDate}
            </strong>
            <h2 className="my-3 font-headline text-2xl">
              {p.edition?.prediction}
            </h2>
            <p className="mb-4">{p.edition?.explanation}</p>
            <Link className="underline" href={articlePath(p)}>
              {p.title} · {(p.publishAt || p.date).split("T")[0]}
            </Link>
          </article>
        ))}
      </main>
      <Footer />
    </>
  );
}
