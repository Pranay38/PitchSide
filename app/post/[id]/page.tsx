import Image from "next/image";
import { Clock, Tag } from "lucide-react";
import { ArticleChannels } from "@/app/components/ArticleChannels";
import { ReaderSignals } from "@/app/components/ReaderSignals";
import { publicPrediction, channelUrl } from "@/app/lib/newsroom";
import { articleAuthor, publicationPublisher, serializeJsonLd } from "@/app/lib/publication";
import { EditorialReading } from "@/app/components/EditorialReading";
import { selectRelatedReading } from "@/app/lib/matchdayContent";
import type { BlogPost } from "@/app/data/posts";
import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { getPostByIdServer, getPublishedPostsServer } from "@/lib/server-data";
import { parseHtmlOnServer } from "@/lib/serverHtmlParser";
import { Header } from "@/app/components/Header";
import { Footer } from "@/app/components/Footer";
import { Breadcrumbs } from "@/app/components/Breadcrumbs";

import Link from "next/link";

import { topicPath } from "@/app/lib/contentPaths";
import { 
  getArticleContentModel, 
  buildQuickSummary 
} from "@/app/lib/articleModel";
import { generateHowToSchema, generateVideoSchema } from "@/lib/schema-generators";
import { ArticleContentRenderer } from "@/app/components/ArticleContentRenderer";
import { ArticleAudioPlayer } from "@/app/components/ArticleAudioPlayer";
import { RecommendedArticles } from "@/app/components/RecommendedArticles";
import { ArticleEndCTA } from "@/app/components/ArticleEndCTA";
import { ShareBar } from "@/app/components/ShareBar";
import { PostActionsClient } from "./PostActionsClient";
import { PostTrackersClient } from "./PostTrackersClient";
import { PostEmbedHydrationClient } from "./PostEmbedHydrationClient";
import { AdaptiveArticleHeader } from "@/app/components/AdaptiveArticleHeader";
import { MilestoneScrubber } from "@/app/components/MilestoneScrubber";
import { HotTakeHeatIndex } from "@/app/components/HotTakeHeatIndex";
import { TopicClusterNav } from "@/app/components/TopicClusterNav";
import { auth } from "@clerk/nextjs/server";
import { hasExceededMetering } from "@/app/lib/metering";
export const revalidate = 3600; // 1 hour

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ preview?: string | string[] }>;
}

/** Drafts and future-scheduled posts are not public. */
function isPubliclyVisible(post: { isDraft?: boolean; publishAt?: string }): boolean {
  return !post.isDraft && (!post.publishAt || new Date(post.publishAt) <= new Date());
}

/** A hidden post can be opened only with its own preview token. */
function canViewPost(post: { isDraft?: boolean; publishAt?: string; previewToken?: string }, preview?: string): boolean {
  return isPubliclyVisible(post) || (!!preview && !!post.previewToken && preview === post.previewToken);
}

function previewParam(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateStaticParams() {
  const posts = await getPublishedPostsServer();
  return posts.map((post: any) => ({
    id: post.slug || post.id,
  }));
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { id } = await params;
  const preview = previewParam((await searchParams).preview);
  const post = await getPostByIdServer(id);

  if (!post || !canViewPost(post, preview)) {
    return { title: "Post Not Found", robots: { index: false, follow: false } };
  }
  const isPreview = !isPubliclyVisible(post);

  const ogImageUrl = `https://www.thetouchlinedribble.in/api/og?title=${encodeURIComponent(post.title)}${post.club ? `&club=${encodeURIComponent(post.club)}` : ""}${post.date ? `&date=${encodeURIComponent(post.date)}` : ""}${post.coverImage ? `&image=${encodeURIComponent(post.coverImage)}` : ""}`;
  
  // Use the raw cover image for social previews if available, otherwise fallback to the generated one
  const socialImage = post.coverImage || ogImageUrl;

  // ── Auto SEO Title ──
  const rawTitle = post.seo?.title || post.title;
  const seoTitle = (() => {
    let t = rawTitle.replace(/^The Touchline Dribble['']s\s+/i, "");
    if (t.length <= 57) return t;
    const truncated = t.substring(0, 57).replace(/\s+\S*$/, "");
    return truncated.length > 20 ? truncated : t.substring(0, 57);
  })();

  // ── Auto Meta Description ──
  const seoDescription = post.seo?.description 
    || (post.excerpt?.length > 155 
      ? post.excerpt.substring(0, 152).replace(/\s+\S*$/, "") + "..." 
      : post.excerpt || "");

  // ── Auto Focus Keywords ──
  const keywords = post.seo?.focusKeywords?.length 
    ? post.seo.focusKeywords 
    : (() => {
        const stopWords = new Set(["the", "a", "an", "and", "or", "in", "of", "to", "for", "is", "at", "by", "on", "s", "it", "its"]);
        const titleWords = (post.title || "")
          .toLowerCase()
          .replace(/[^a-z0-9\s'-]/g, "")
          .split(/\s+/)
          .filter((w: string) => w.length > 2 && !stopWords.has(w));
        const tagKeywords = (post.tags || []).map((t: string) => t.toLowerCase());
        const clubKeyword = post.club && post.club !== "General" ? [post.club.toLowerCase()] : [];
        return [...new Set([...tagKeywords, ...clubKeyword, ...titleWords])].slice(0, 7);
      })();

  return {
    title: seoTitle,
    description: seoDescription,
    ...(keywords.length > 0 && { keywords }),
    openGraph: {
      title: seoTitle,
      description: seoDescription,
      type: "article",
      url: `https://www.thetouchlinedribble.in/post/${post.slug || post.id}`,
      images: [
        {
          url: socialImage,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
      siteName: "The Touchline Dribble",
      publishedTime: post.publishAt || post.date ? new Date(post.publishAt || post.date).toISOString() : undefined,
      modifiedTime: post.updatedAt ? new Date(post.updatedAt).toISOString() : undefined,
      ...(post.author ? { authors: [post.author] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: seoTitle,
      description: seoDescription,
      images: [socialImage],
      site: "@TouchlineDribbl",
      creator: "@TouchlineDribbl",
    },
    alternates: {
      canonical: `https://www.thetouchlinedribble.in/post/${post.slug || post.id}`,
    },
    ...(isPreview ? { robots: { index: false, follow: false } } : {}),
  };
}

export default async function BlogPostPage({ params, searchParams }: Props) {
  const { id } = await params;
  const preview = previewParam((await searchParams).preview);
  
  // 1. Quick lookup for redirect check FIRST (before expensive allPosts fetch)
  const post = await getPostByIdServer(id);

  // Drafts and scheduled posts are hidden unless the request carries their preview token.
  if (!post || !canViewPost(post, preview)) {
    notFound();
  }

  // 2. Redirect to canonical slug if accessed via numeric ID  
  if (post.slug && id !== post.slug) {
    if (!isPubliclyVisible(post)) redirect(`/post/${post.slug}?preview=${encodeURIComponent(preview || "")}`);
    permanentRedirect(`/post/${post.slug}`);
  }

  const relatedReading = selectRelatedReading(post as BlogPost, await getPublishedPostsServer() as BlogPost[]);
  const readingLink = (item?: BlogPost) => item ? { id: item.id, slug: item.slug, title: item.title } : undefined;

  // 3. Prepare content models
  const articleContentModel = post.content ? getArticleContentModel(post.content, parseHtmlOnServer) : null;

  const isMedical = post.tags?.some((t: string) => t.toLowerCase() === "injury" || t.toLowerCase() === "medical");

  // 4. Server-Side Gating Logic
  const { userId } = await auth();
  const isGated = !userId && (post.gatekeepPoint || 0) > 0 && (await hasExceededMetering());

  if (isGated && articleContentModel) {
    const gatekeepPoint = post.gatekeepPoint || 0;
    if (articleContentModel.isRich && articleContentModel.richBlocks) {
      const cutOffIndex = Math.ceil((gatekeepPoint / 100) * articleContentModel.richBlocks.length);
      articleContentModel.richBlocks = articleContentModel.richBlocks.slice(0, cutOffIndex);
    } else if (!articleContentModel.isRich && articleContentModel.blocks) {
      const cutOffIndex = Math.ceil((gatekeepPoint / 100) * articleContentModel.blocks.length);
      articleContentModel.blocks = articleContentModel.blocks.slice(0, cutOffIndex);
    } else if (articleContentModel.html) {
      const parts = articleContentModel.html.split("</p>");
      if (parts.length > 1) {
        const cutOffIndex = Math.max(1, Math.ceil((gatekeepPoint / 100) * (parts.length - 1)));
        articleContentModel.html = parts.slice(0, cutOffIndex).join("</p>") + "</p>";
      } else {
        const cutOffIndex = Math.ceil((gatekeepPoint / 100) * articleContentModel.html.length);
        articleContentModel.html = articleContentModel.html.substring(0, cutOffIndex) + "...";
      }
    }
  }

  // ── Auto SEO Title ──
  const rawTitle = post.seo?.title || post.title;
  const seoTitle = (() => {
    let t = rawTitle.replace(/^The Touchline Dribble['']s\s+/i, "");
    if (t.length <= 57) return t;
    const truncated = t.substring(0, 57).replace(/\s+\S*$/, "");
    return truncated.length > 20 ? truncated : t.substring(0, 57);
  })();

  // ── Auto Meta Description ──
  const seoDescription = post.seo?.description 
    || (post.excerpt?.length > 155 
      ? post.excerpt.substring(0, 152).replace(/\s+\S*$/, "") + "..." 
      : post.excerpt || "");

  // ── Auto Focus Keywords ──
  const keywords = post.seo?.focusKeywords?.length 
    ? post.seo.focusKeywords 
    : (() => {
        const stopWords = new Set(["the", "a", "an", "and", "or", "in", "of", "to", "for", "is", "at", "by", "on", "s", "it", "its"]);
        const titleWords = (post.title || "")
          .toLowerCase()
          .replace(/[^a-z0-9\s'-]/g, "")
          .split(/\s+/)
          .filter((w: string) => w.length > 2 && !stopWords.has(w));
        const tagKeywords = (post.tags || []).map((t: string) => t.toLowerCase());
        const clubKeyword = post.club && post.club !== "General" ? [post.club.toLowerCase()] : [];
        return [...new Set([...tagKeywords, ...clubKeyword, ...titleWords])].slice(0, 7);
      })();

  // JSON-LD structured data for the article
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": ["Article", "BlogPosting"],
    ...(isMedical && { additionalType: "MedicalWebPage" }),
    headline: seoTitle,
    description: seoDescription,
    ...(keywords.length > 0 && { keywords: keywords.join(", ") }),
    image: [post.coverImage],
    datePublished: post.publishAt || post.date
      ? new Date(post.publishAt || post.date).toISOString()
      : undefined,
    dateModified: post.updatedAt
      ? new Date(post.updatedAt).toISOString()
      : post.publishAt || post.date
        ? new Date(post.publishAt || post.date).toISOString()
        : undefined,
    articleSection: (post.club && post.club !== "General" ? post.club : post.tags?.[0]) || "Football",
    wordCount: post.content?.split(/\s+/).length || 0,
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["article h1", "article .quick-summary", "article h2", "article h2 + p"],
    },
    author: [articleAuthor(post.author)],
    publisher: publicationPublisher,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://www.thetouchlinedribble.in/post/${post.slug || post.id}`,
    },
    isAccessibleForFree: !isGated,
    ...(isGated && {
      hasPart: {
        "@type": "WebPageElement",
        isAccessibleForFree: false,
        cssSelector: ".pitchside-article-content-gated"
      }
    }),
  };

  const schemaArray = [jsonLd];

  // HowTo Schema
  const isHowTo = post.tags?.some((t: string) => 
    ["tactics", "guide", "tutorial", "how to"].includes(t.toLowerCase())
  ) || articleContentModel?.headings.some(h => /^(step\s*\d+|how\s+to)/i.test(h.text));

  if (isHowTo && articleContentModel) {
    const stepHeadings = articleContentModel.headings.filter(h => 
      /^(step\s*\d+|how\s+to|\d+\.)/i.test(h.text)
    );
    const headingsToUse = stepHeadings.length > 0 ? stepHeadings : articleContentModel.headings;
    
    if (headingsToUse.length > 0) {
      const steps = headingsToUse.map(h => ({
        name: h.text,
        text: h.text
      }));
      schemaArray.push(generateHowToSchema(post.title, steps));
    }
  }

  // VideoObject Schema for YouTube Embeds
  if (post.content) {
    const ytRegex = /(?:youtube\.com\/embed\/|youtu\.be\/)([\w-]+)/g;
    let match;
    const videoIds = new Set<string>();
    while ((match = ytRegex.exec(post.content)) !== null) {
      videoIds.add(match[1]);
    }

    videoIds.forEach(videoId => {
      schemaArray.push(generateVideoSchema({
        name: `${post.title} Video`,
        description: post.excerpt || `Video embed for ${post.title}`,
        thumbnailUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
        uploadDate: post.publishAt || post.date || new Date().toISOString(),
        embedUrl: `https://www.youtube.com/embed/${videoId}`
      }));
    });
  }

  // FAQPage Schema
  if (articleContentModel?.faqItems && articleContentModel.faqItems.length > 0) {
    const faqJsonLd = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: articleContentModel.faqItems.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    };
    schemaArray.push(faqJsonLd);
  } else if (articleContentModel?.headings && post.content) {
    const questionHeadings = articleContentModel.headings.filter((h: any) =>
      /\?\s*$/.test(h.text) || /^(who|why|how|what|is|can|should|does|do|will)\s/i.test(h.text)
    );

    if (questionHeadings.length >= 2) {
      const contentLower = post.content;
      const faqEntries: { question: string; answer: string }[] = [];

      for (const qh of questionHeadings) {
        const headingPattern = new RegExp(
          `<h[23][^>]*id=["']${qh.id}["'][^>]*>.*?</h[23]>\\s*(<p[^>]*>.*?</p>)`,
          "is"
        );
        const match = contentLower.match(headingPattern);
        if (match && match[1]) {
          const answerText = match[1].replace(/<[^>]*>/g, "").trim();
          if (answerText.length > 30) {
            faqEntries.push({
              question: qh.text.replace(/\?\s*$/, "") + "?",
              answer: answerText,
            });
          }
        }
      }

      if (faqEntries.length >= 2) {
        schemaArray.push({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqEntries.map(item => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer,
            },
          })),
        });
      }
    }
  }

  // SportsEvent / Person Schema based on tags
  if (post.tags && Array.isArray(post.tags)) {
    const isMatchAnalysis = post.tags.some((t: string) => t.toLowerCase().includes("vs") || t.toLowerCase().includes("match"));
    if (isMatchAnalysis && post.club) {
      const matchJsonLd = {
        "@context": "https://schema.org",
        "@type": "SportsEvent",
        name: `${post.club} Match`,
        sport: "Soccer",
        homeTeam: { "@type": "SportsTeam", name: post.club },
        description: post.seo?.description || post.excerpt || `Tactical analysis of ${post.club}'s recent match.`,
      };
      schemaArray.push(matchJsonLd);
    }

    if (post.playerName) {
      const personJsonLd = {
        "@context": "https://schema.org",
        "@type": "Person",
        name: post.playerName,
        memberOf: post.club ? { "@type": "SportsTeam", name: post.club } : undefined,
        jobTitle: "Soccer Player",
      };
      schemaArray.push(personJsonLd);
    }
  }

  // ItemList Schema for ranked/numbered posts
  if (articleContentModel?.headings) {
    const rankedHeadings = articleContentModel.headings.filter((h: any) =>
      /^\d+\.\s+/.test(h.text)
    );

    if (rankedHeadings.length >= 5) {
      const itemListJsonLd = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: seoTitle,
        description: seoDescription,
        numberOfItems: rankedHeadings.length,
        itemListOrder: "https://schema.org/ItemListOrderDescending",
        itemListElement: rankedHeadings.map((h: any, idx: number) => {
          const nameMatch = h.text.match(/^\d+\.\s+(.+)/);
          const playerName = nameMatch ? nameMatch[1] : h.text;
          return {
            "@type": "ListItem",
            position: idx + 1,
            name: playerName,
            url: `https://www.thetouchlinedribble.in/post/${post.slug || post.id}#${h.id}`,
          };
        }),
      };
      schemaArray.push(itemListJsonLd);
    }
  }

  // BreadcrumbList JSON-LD for rich SERP breadcrumbs
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://www.thetouchlinedribble.in" },
      ...(post.tags?.[0] || post.club ? [{
        "@type": "ListItem",
        position: 2,
        name: post.tags?.[0] || post.club,
        item: `https://www.thetouchlinedribble.in/topic/${encodeURIComponent((post.tags?.[0] || post.club || "").toLowerCase().replace(/\s+/g, "-"))}`,
      }] : []),
      { "@type": "ListItem", position: post.tags?.[0] || post.club ? 3 : 2, name: post.title },
    ],
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] transition-colors duration-300 dark:bg-[#0B1120]">
      {/* Invisible trackers for reading history and saving progress */}
      <PostTrackersClient postId={post.id} />
      
      {schemaArray.map((schema, index) => (
        <script
          key={`schema-${index}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
        />
      ))}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      
      <Header />
      <AdaptiveArticleHeader title={post.title} />

      <main>
        <section className="relative overflow-hidden">
          <div className="absolute inset-0">
            {post.coverImage && (
              <Image src={post.coverImage} alt={post.title} fill priority sizes="100vw" className="object-cover" />
            )}
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,23,42,0.3),rgba(15,23,42,0.82))]" />
          </div>

          <div className="relative mx-auto flex min-h-[420px] w-full max-w-[1180px] items-end px-4 py-10 sm:px-6 md:min-h-[520px]">
            <div className="max-w-4xl">
              <Breadcrumbs
                items={[
                  { label: post.tags[0] || post.club, href: topicPath(post.tags[0] || post.club) },
                  { label: post.title },
                ]}
              />

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {post.tags.map((tag: string) => (
                  <Link
                    href={topicPath(tag)}
                    key={tag}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${
                      tag === post.club
                        ? "bg-[#16A34A] text-white"
                        : "bg-white/12 text-white backdrop-blur-sm"
                    }`}
                  >
                    <Tag className="h-3 w-3" />
                    {tag}
                  </Link>
                ))}
              </div>

              <h1 className="mt-6 text-4xl font-black font-outfit leading-[0.95] text-white md:text-6xl">
                {post.title}
              </h1>
              <p className="mt-4 max-w-3xl text-lg leading-8 text-white/78 md:text-xl">
                {post.excerpt}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-white/70">
                <Link href="/about" className="flex items-center gap-2 hover:text-white transition-colors">
                  <div className="h-7 w-7 rounded-full bg-gradient-to-br from-[#16A34A] to-[#4ade80] flex items-center justify-center">
                    <span className="text-xs font-bold text-white">P</span>
                  </div>
                  <span className="font-semibold text-white/90">{post.author || "Pranay Agrawal"}</span>
                </Link>
                <span className="text-white/40">•</span>
                <span>{post.date}</span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {post.readTime}
                </span>
              </div>

              <div className="mt-4">
                <ShareBar
                  title={post.title}
                  url={`https://www.thetouchlinedribble.in/post/${post.slug || post.id}`}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto grid w-full max-w-[1300px] gap-8 px-4 py-10 sm:px-6 xl:grid-cols-[200px_minmax(0,1fr)_280px]">
          <aside className="w-full hidden xl:block relative">
            <MilestoneScrubber />
          </aside>
          
          <article className="mx-auto w-full min-w-0 max-w-[760px] xl:max-w-none xl:px-4">
            {/* Interactive actions block (Like, Bookmark, Follow) */}
            <PostActionsClient 
              post={{
                id: post.id,
                title: post.title,
                club: post.club,
                playerName: post.playerName,
                likedBy: post.likedBy || []
              }} 
            />

            {articleContentModel && (
              <ArticleAudioPlayer
                title={post.title}
                excerpt={post.excerpt}
                model={articleContentModel}
              />
            )}


            {channelUrl(post.edition?.reel,"reel") && <a className="mt-4 inline-block font-semibold underline underline-offset-4" href={channelUrl(post.edition?.reel,"reel")}>Watch the Reel on Instagram ↗</a>}
            {post.editorial?.verdict && <aside className="my-8 rounded-2xl border border-border bg-secondary/40 p-6" aria-label="Our verdict"><p className="text-xs font-bold uppercase tracking-widest text-primary">Our verdict</p><p className="mt-3 font-headline text-2xl text-foreground">{post.editorial.verdict}</p></aside>}
            {/* Content Renderer (Renders static HTML for crawlers, hydrating glossary on mount) */}
            <PostEmbedHydrationClient>
              {articleContentModel && (
                 <ArticleContentRenderer postId={post.id} model={articleContentModel} isServerGated={isGated} gatekeepPoint={post.gatekeepPoint || 0} />
              )}
            </PostEmbedHydrationClient>

            {!isGated && <>
              {!!post.editorial?.evidence?.filter((item: { text: string }) => item.text.trim()).length && <section className="my-10" aria-label="Why we think this"><h2 className="font-headline text-2xl mb-4">Why we think this</h2><ul className="space-y-4 list-disc pl-5">{post.editorial.evidence.filter((item: { text: string }) => item.text.trim()).map((item: { text: string; sourceUrl?: string }, index: number) => <li key={index}>{item.text}{item.sourceUrl && /^https?:\/\//i.test(item.sourceUrl) && <a className="ml-2 text-primary underline" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">Source {index + 1}</a>}</li>)}</ul></section>}
              {post.editorial?.counterargument && <section className="my-10 rounded-2xl border border-border p-6"><h2 className="font-headline text-2xl mb-3">The strongest counterargument</h2><p className="leading-relaxed">{post.editorial.counterargument}</p></section>}
            </>}
            {isPubliclyVisible(post) && <ReaderSignals postId={post.id} gated={isGated} />}
            {post.edition?.correction && <aside className="my-6 border-l-4 border-primary pl-4"><strong>Correction</strong> {post.edition.correction}</aside>}
            {!isGated && publicPrediction(post.edition) && <Link href="/receipts" className="block py-4 underline">Review this prediction in The Receipts →</Link>}
            {isPubliclyVisible(post) && !isGated && <ArticleChannels title={post.title} id={post.id} slug={post.slug} edition={post.edition} author={post.author || "Pranay Agrawal"}
              quote={[post.editorial?.shareQuote,post.editorial?.verdict,post.title].find(t=>t?.trim() && t.length<=200) || post.title.slice(0,200)} />}
            <EditorialReading fallback={readingLink(relatedReading.fallback)} postId={post.id} perspectiveUsesCurrentExplainer={relatedReading.perspectiveUsesCurrentExplainer} background={readingLink(relatedReading.background)} perspective={readingLink(relatedReading.perspective)} />
            <ArticleEndCTA postId={post.id} club={post.club} config={post.articleCta} />

            {/* Hot Take Heat Index — interactive polls from the editor */}
            {post.hotTakes && post.hotTakes.length > 0 && (
              <div className="mt-10 space-y-6">
                {post.hotTakes.map((take: { id: string; statement: string }) => (
                  <HotTakeHeatIndex
                    key={take.id}
                    postId={post.id}
                    takeId={take.id}
                    statement={take.statement}
                  />
                ))}
              </div>
            )}

            <TopicClusterNav topicLabel={post.tags?.[0] || post.club} />

          </article>
          
          <aside className="w-full xl:w-[280px] hidden xl:block space-y-8">
            <RecommendedArticles articleId={post.id} />
          </aside>
        </section>
      </main>
      
      <Footer />
    </div>
  );
}
