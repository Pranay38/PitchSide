import { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/app/components/Header";
import { Footer } from "@/app/components/Footer";
import { getLeagueData } from "@/app/lib/data-fetcher";
import { getPublishedPostsServer } from "@/lib/server-data";
import {
  LEAGUE_COMPETITIONS,
  MATCH_WINDOW_DAYS,
  TOP_SCORERS_LIMIT,
  getMatches,
  getStandings,
  getTopScorers,
  splitMatches,
} from "@/app/lib/footballData";
import { DataCredit, FixtureList, ScorerList, StandingsTable, liveLabel } from "@/app/components/LiveFootball";
import { SectionMarker } from "@/app/components/SectionMarker";
import { ArticleCard } from "@/app/components/ui/blog-post-card";

export const revalidate = 900; // live table, scorers and fixtures refresh every 15 minutes

export async function generateMetadata({ params }: { params: Promise<{ league: string }> }): Promise<Metadata> {
  const { league: slug } = await params;
  const leagueData = await getLeagueData(slug);
  
  if (!leagueData) {
    return { title: "League Not Found" };
  }

  return {
    title: `${leagueData.name} Tactical Analysis & News 2026 | The Touchline Dribble`,
    description: leagueData.description,
  };
}

export default async function LeagueHubPage({ params }: { params: Promise<{ league: string }> }) {
  const { league: slug } = await params;
  
  const leagueData = await getLeagueData(slug);
  
  if (!leagueData) {
    return (
      <div className="page-atmosphere min-h-screen">
        <Header />
        <main className="mx-auto max-w-3xl px-4 py-24 text-center">
          <h1 className="font-headline text-4xl font-bold tracking-tight text-foreground">League not found</h1>
          <p className="mt-3 text-muted-foreground">We couldn&apos;t find that league.</p>
          <Link href="/" className="mt-8 inline-block text-sm font-bold text-primary">Return home</Link>
        </main>
        <Footer />
      </div>
    );
  }

  // Fetch relevant posts
  const allPosts = await getPublishedPostsServer();
  const leaguePosts = allPosts.filter((post: any) => 
    post.tags?.some((tag: string) => tag.toLowerCase() === leagueData.name.toLowerCase())
  ).slice(0, 6);

  const competition = LEAGUE_COMPETITIONS[slug];
  const [standings, scorers, matches] = competition
    ? await Promise.all([
        getStandings(competition),
        getTopScorers(competition, TOP_SCORERS_LIMIT),
        getMatches(competition, MATCH_WINDOW_DAYS, MATCH_WINDOW_DAYS),
      ])
    : [null, null, null];
  const { results, upcoming } = splitMatches(matches || []);

  return (
    <div className="page-atmosphere min-h-screen">
      <Header />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SportsOrganization",
            name: leagueData.name,
            sport: "Football",
            description: leagueData.description,
            location: {
              "@type": "Place",
              name: leagueData.country
            }
          }),
        }}
      />
      
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://www.thetouchlinedribble.in" },
              { "@type": "ListItem", position: 2, name: leagueData.name },
            ],
          }),
        }}
      />

      <main className="mx-auto w-full max-w-7xl px-4 py-10 lg:px-6">
        <nav aria-label="Breadcrumb" className="dateline mb-10 flex items-center gap-2">
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
          <span aria-hidden>/</span>
          <span className="text-foreground">{leagueData.name}</span>
        </nav>

        <header className="mb-14 max-w-3xl">
          <p className="kicker mb-3">{leagueData.country}</p>
          <h1 className="font-headline text-5xl font-bold leading-[1.02] tracking-[-0.03em] text-foreground sm:text-6xl">
            {leagueData.name}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{leagueData.description}</p>
        </header>

        <div className="grid gap-14 lg:grid-cols-[1fr_22rem]">
          <div className="min-w-0 space-y-20">
            {(results.length > 0 || upcoming.length > 0) && (
              <section aria-label="Results and fixtures">
                <SectionMarker minute="Live" label="Results and fixtures" />
                <div className="grid gap-10 xl:grid-cols-2">
                  {results.length > 0 && (
                    <div>
                      <h2 className={`${liveLabel} mb-3`}>Latest results</h2>
                      <FixtureList matches={results.slice(0, 8)} />
                    </div>
                  )}
                  {upcoming.length > 0 && (
                    <div>
                      <h2 className={`${liveLabel} mb-3`}>Next up · UK time</h2>
                      <FixtureList matches={upcoming.slice(0, 8)} />
                    </div>
                  )}
                </div>
              </section>
            )}

            {scorers && (
              <section aria-label="Top scorers">
                <SectionMarker minute="Live" label="Golden Boot race" />
                <ScorerList scorers={scorers} />
              </section>
            )}

            {leaguePosts.length > 0 && (
              <section aria-label={`${leagueData.name} analysis`}>
                <SectionMarker minute="Read" label={`Our ${leagueData.name} analysis`} />
                <div className="grid gap-6 md:grid-cols-2">
                  {leaguePosts.map((post: any) => (
                    <Link key={post.id} href={`/post/${post.slug || post.id}`} className="block h-full">
                      <ArticleCard
                        headline={post.title}
                        excerpt={post.excerpt}
                        cover={post.coverImage}
                        tag={post.club}
                        readingTime={post.readTime}
                        publishedAt={post.publishAt || post.date}
                        className="h-full"
                      />
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            {standings ? (
              <StandingsTable rows={standings} caption="Table" />
            ) : (
              <p className="text-sm text-muted-foreground">The live table is unavailable right now.</p>
            )}
            <DataCredit />
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
