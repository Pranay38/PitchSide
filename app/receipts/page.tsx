import { RecordBook } from "@/app/components/RecordBook";
import Link from "next/link";
import { Header } from "@/app/components/Header";
import { Footer } from "@/app/components/Footer";
import { getPublishedPostsServer } from "@/lib/server-data";
import { publishedPosts } from "@/app/lib/matchdayContent";
import { publicPrediction, articlePath, reviewDue } from "@/app/lib/newsroom";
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
        <RecordBook
          entries={posts.map((p) => ({
            id: p.id,
            title: p.title,
            path: articlePath(p),
            made: (p.publishAt || p.date).split("T")[0],
            prediction: p.edition!.prediction!,
            review: p.edition!.reviewDate!,
            outcome: p.edition!.outcome || "Pending",
            reason: p.edition!.explanation || "",
            due: reviewDue(
              p,
              new Date().toLocaleDateString("sv-SE", {
                timeZone: "Asia/Kolkata",
              }),
            ),
          }))}
        />
      </main>
      <Footer />
    </>
  );
}
