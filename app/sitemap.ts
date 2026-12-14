import { validContentDate } from "@/app/lib/publication";
import type { MetadataRoute } from 'next';
import { getPublishedPostsServer, getSiteSettingsServer, getStoriesServer } from '@/lib/server-data';
import { slugify } from '@/app/lib/contentPaths';
import { footballGlossary, termSlug } from '@/app/data/footballGlossary';

import fs from 'fs';
import path from 'path';

// Regenerate sitemap every hour so new posts appear without a redeploy
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, stories, siteSettings] = await Promise.all([
    getPublishedPostsServer(),
    getStoriesServer(),
    getSiteSettingsServer(),
  ]);
  const baseUrl = 'https://www.thetouchlinedribble.in';
  const nonClubLabels = new Set([
    'analysis',
    'champions league',
    'general',
    'la liga',
    'match preview',
    'match review',
    'opinion',
    'premier league',
    'tactics',
    'transfers',
  ]);

  // Base routes
  const routes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      changeFrequency: 'always',
      priority: 1,
    },
    {
      url: `${baseUrl}/stories`,
      changeFrequency: 'daily',
      priority: 0.9,
    },

    {
      url: `${baseUrl}/tactics`,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/leaderboard`,
      changeFrequency: 'daily',
      priority: 0.8,
    },
  ];

  // Static content pages (previously missing from sitemap)
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/learn`, priority: 0.8, changeFrequency: 'weekly' as const },
    { url: `${baseUrl}/archive`, priority: 0.8, changeFrequency: 'daily' as const },
    { url: `${baseUrl}/debates`, priority: 0.7, changeFrequency: 'daily' as const },
    { url: `${baseUrl}/weekly-verdicts`, priority: 0.7, changeFrequency: 'daily' as const },
    { url: `${baseUrl}/weekly-roundup`, priority: 0.7, changeFrequency: 'weekly' as const },
    { url: `${baseUrl}/for-you`, priority: 0.7, changeFrequency: 'daily' as const },
    { url: `${baseUrl}/glossary`, priority: 0.6, changeFrequency: 'weekly' as const },
    { url: `${baseUrl}/collections`, priority: 0.6, changeFrequency: 'weekly' as const },
    // Only list the reader vote while a shortlist is configured.
    ...((siteSettings as any)?.pots?.contenders?.length
      ? [{ url: `${baseUrl}/pots`, priority: 0.6, changeFrequency: 'weekly' as const }]
      : []),
    { url: `${baseUrl}/world-cup-xi`, priority: 0.6, changeFrequency: 'weekly' as const },
    { url: `${baseUrl}/subscribe`, priority: 0.6, changeFrequency: 'monthly' as const },
    { url: `${baseUrl}/about`, priority: 0.5, changeFrequency: 'monthly' as const },
  ];

  // Article pages
  const postRoutes = posts.map((post: any) => ({
    url: `${baseUrl}/post/${post.slug || post.id}`,
    lastModified: validContentDate(post.updatedAt) || validContentDate(post.publishAt || post.date),
    changeFrequency: 'daily' as const,
    priority: 0.8,
  }));

  // Story pages
  const storyRoutes = stories.map((story: any) => ({
    url: `${baseUrl}/stories/${story.slug}`,
    lastModified: validContentDate(story.updatedAt) || validContentDate(story.publishedAt || story.date),
    changeFrequency: 'daily' as const,
    priority: 0.9,
  }));

  // Topic/tag pages. Keep one-post topic archives out of the sitemap; they are
  // useful for browsing, but too thin and duplicate-adjacent for Google.
  const tagCounts = new Map<string, { tag: string; count: number; lastModified: Date | undefined }>();
  for (const post of posts) {
    for (const tag of post.tags || []) {
      const tagSlug = slugify(String(tag));
      if (!tagSlug) continue;
      const postModified = validContentDate(post.updatedAt) || validContentDate(post.publishAt || post.date);
      const previous = tagCounts.get(tagSlug);
      tagCounts.set(tagSlug, {
        tag: String(tag),
        count: (previous?.count || 0) + 1,
        lastModified: previous?.lastModified && (!postModified || previous.lastModified > postModified) ? previous.lastModified : postModified,
      });
    }
  }
  const tagRoutes: MetadataRoute.Sitemap = [...tagCounts.entries()]
    .filter(([, value]) => value.count >= 2)
    .map(([tagSlug, value]) => ({
      url: `${baseUrl}/topic/${tagSlug}`,
      lastModified: value.lastModified,
      changeFrequency: 'daily' as const,
      priority: 0.7,
    }));

  // Club hub pages (auto-generated from unique clubs across all posts)
  const uniqueClubs = [...new Set(posts.map((p: any) => p.club).filter(Boolean))]
    .filter((club) => !nonClubLabels.has(String(club).trim().toLowerCase()));
  const clubRoutes: MetadataRoute.Sitemap = uniqueClubs.map((club: string) => ({
    url: `${baseUrl}/club/${slugify(club)}`,
    changeFrequency: 'daily' as const,
    priority: 0.7,
  }));



  const glossaryRoutes: MetadataRoute.Sitemap = footballGlossary.map((entry) => ({
    url: `${baseUrl}/glossary/${termSlug(entry.term)}`,
    changeFrequency: 'monthly' as const,
    priority: 0.5,
  }));

  // ─── Programmatic SEO: Comparison Pages ───
  let comparisonRoutes: MetadataRoute.Sitemap = [];
  try {
    const comparisonDataPath = path.join(process.cwd(), 'data', 'comparisons.json');
    if (fs.existsSync(comparisonDataPath)) {
      const comparisonData = JSON.parse(fs.readFileSync(comparisonDataPath, 'utf-8'));
      comparisonRoutes = comparisonData.map((c: any) => ({
        url: `${baseUrl}/vs/${c.slug}`,
        lastModified: validContentDate(c.lastUpdated),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }));
    }
  } catch (e) {
    console.error('Sitemap: Failed to load comparison data', e);
  }

  // ─── League Hub Pages ───
  const leagueSlugs = ['premier-league', 'la-liga', 'serie-a', 'bundesliga', 'ligue-1'];
  const leagueRoutes: MetadataRoute.Sitemap = leagueSlugs.map(slug => ({
    url: `${baseUrl}/${slug}`,
    changeFrequency: 'daily' as const,
    priority: 0.8,
  }));

  return [...routes, ...staticPages, ...postRoutes, ...storyRoutes, ...tagRoutes, ...clubRoutes, ...glossaryRoutes, ...comparisonRoutes, ...leagueRoutes];
}
