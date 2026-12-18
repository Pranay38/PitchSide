import { topicFor, topics } from "@/app/lib/newsroom";
import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedPostsServer } from "@/lib/server-data";
import { Header } from "@/app/components/Header";
import { Footer } from "@/app/components/Footer";
import { PostCard } from "@/app/components/PostCard";
import { SectionMarker } from "@/app/components/SectionMarker";
import { isExplainer, publishedPosts } from "@/app/lib/matchdayContent";
import type { BlogPost } from "@/app/data/posts";
export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Learn Football | The Touchline Dribble",
  description:
    "Understand the game behind the opinions: football tactics, squad building, rules and competitions explained.",
  alternates: { canonical: "https://www.thetouchlinedribble.in/learn" },
};
export default async function LearnPage() {
  const posts = publishedPosts(
    (await getPublishedPostsServer()) as BlogPost[],
  ).filter(isExplainer);
  const groups = [...topics, {key:"other",title:"More explainers"}].map(topic=>({
    name:topic.title, key:topic.key, matches:(p:BlogPost)=>(topicFor(p)?.key || "other")===topic.key,
  }));
  return (
    <div className="page-atmosphere min-h-screen">
      <Header />
      <main className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6">
        <SectionMarker minute="30′" label="Understand the Game" />
        <h1 className="font-headline text-4xl sm:text-5xl font-bold text-foreground">
          The knowledge behind the opinions.
        </h1>
        <p className="mt-4 max-w-2xl text-muted-foreground leading-relaxed">
          Explore the ideas, decisions and rules that shape football. Start with
          a concept, then see how it connects to the latest talking points.
        </p>
        <nav aria-label="Guide topics" className="mt-6 flex flex-wrap gap-4">
          {groups.filter(g=>posts.some(g.matches)).map(g=><a key={g.key} className="underline underline-offset-4" href={"#"+g.key}>{g.name}</a>)}
        </nav>
        <div className="my-8 flex flex-wrap gap-4">
          {["Timelines","Compare","Quizzes","Receipts","For-you"].map(name=><Link className="rounded-full border border-border px-5 py-3 font-semibold hover:bg-secondary" key={name} href={"/"+name.toLowerCase()}>{name==="Compare"?"Compare players":name==="For-you"?"Your clubs":name}</Link>)}
          <Link
            href="/glossary"
            className="rounded-full border border-border px-5 py-3 font-semibold hover:bg-secondary"
          >
            Football glossary
          </Link>
          <Link
            href="/football-tactics"
            className="rounded-full border border-border px-5 py-3 font-semibold hover:bg-secondary"
          >
            Explore tactical concepts
          </Link>
        </div>
        {groups.map((group) => {
          const items = posts.filter(group.matches);
          return items.length > 0 ? (
            <section key={group.name} id={group.key} className="mt-14 scroll-mt-28">
              <h2 className="font-headline text-3xl mb-6">{group.name}</h2>
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {items.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    trackingPlacement="learn"
                  />
                ))}
              </div>
            </section>
          ) : null;
        })}
        {!posts.length && (
          <p className="my-12 text-muted-foreground">
            Our dedicated explainers are being prepared. Explore the glossary
            and tactical concepts above in the meantime.
          </p>
        )}
      </main>
      <Footer />
    </div>
  );
}
