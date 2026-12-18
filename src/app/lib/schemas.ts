/**
 * Zod schemas for all external data flows.
 * Provides runtime validation with safe defaults so bad data
 * degrades gracefully instead of crashing the UI.
 */
import { z } from "zod";
import { outcomes } from "./newsroom";

const nullableOptionalString = z.string().nullable().optional().transform((value) => value ?? undefined);
const nullableOptionalBoolean = z.boolean().nullable().optional().transform((value) => value ?? undefined);

// ── Daily Features (homepage sidebar) ──────────────────────────

export const OnThisDaySchema = z.object({
  year: z.string().default(""),
  event: z.string().default("A quiet day in football history."),
});

export const RumorMillSchema = z.object({
  text: z.string(),
  sentimentScore: z.number().min(0).max(100).default(50),
  punchyLine: z.string().optional(),
  playerImageUrl: z.string().optional(),
});

export const ManagerPressureSchema = z.object({
  name: z.string(),
  pressureScore: z.number().min(0).max(100),
});

export const DailyFeaturesSchema = z.object({
  lastUpdated: z.string().default(new Date().toISOString()),
  onThisDay: OnThisDaySchema.optional(),
  rumorMill: RumorMillSchema.optional(),
  managerPressure: z.array(ManagerPressureSchema).default([]),
});

export type ValidatedDailyFeatures = z.infer<typeof DailyFeaturesSchema>;

// ── Blog Post (from /api/posts) ────────────────────────────────

export const EditionSchema = z.object({
  reel: z.string().max(2048).optional(),
  x: z.string().max(2048).optional(),
  substack: z.string().max(2048).optional(),
  reelDate: z.union([z.literal(""),z.string().date()]).optional(),
  reviewDate: z.union([z.literal(""),z.string().date()]).optional(),
  correction: z.string().max(1200).optional(),
  prediction: z.string().max(600).optional(),
  outcome: z.enum(outcomes).optional(),
  explanation: z.string().max(1500).optional(),
  topic: z.string().max(50).optional(),
}).strict();

export const BlogPostSchema = z.object({
  edition: EditionSchema.optional(),
  updatedAt: nullableOptionalString,
  id: z.string(),
  title: z.string().default("Untitled"),
  excerpt: z.string().default(""),
  content: z.string().default(""),
  category: nullableOptionalString,
  contentKind: z.enum(["opinion", "explainer"]).nullish(),
  editorial: z.object({
    verdict: z.string().max(400).optional(),
    evidence: z.array(z.object({ text: z.string().max(1200), sourceUrl: z.string().refine(value => !value || /^https?:\/\//i.test(value), "Use an HTTP(S) source URL").optional() })).max(3).optional(),
    counterargument: z.string().max(2000).optional(),
    backgroundPostId: z.string().optional(),
    shareQuote: z.string().max(280).optional(),
  }).optional(),
  coverImage: z.string().default(""),
  club: z.string().default(""),
  tags: z.array(z.string()).default([]),
  date: z.string().default(""),
  readTime: z.string().default(""),
  views: z.number().optional(),
  thisWeek: nullableOptionalBoolean,
  mustRead: nullableOptionalBoolean,
  editorPick: nullableOptionalBoolean,
  mainStory: nullableOptionalBoolean,
  mediaUrl: nullableOptionalString,
  sofascoreUrl: nullableOptionalString,
  sofascoreWidget: z.any().optional(),
  playerName: nullableOptionalString,
  audioUrl: nullableOptionalString,
  isDraft: nullableOptionalBoolean,
  slug: nullableOptionalString,
  previewToken: nullableOptionalString,
  publishAt: nullableOptionalString,
  poll: z.object({
    question: z.string(),
    options: z.array(z.object({ text: z.string(), votes: z.number() })),
  }).optional(),
  seriesName: nullableOptionalString,
  seriesOrder: z.number().optional(),
  reactions: z.record(z.string(), z.number()).optional(),
  likedBy: z.array(z.string()).optional(),
  author: z.string().optional(),
  format: z.enum(["article", "weekly-verdict"]).optional(),

  hotTakes: z.array(z.object({
    id: z.string(),
    statement: z.string()
  })).optional(),
  
  relatedPostIds: z.array(z.string()).optional(),
  gatekeepPoint: z.number().optional(),
  articleCta: z.object({
    enabled: z.boolean().optional(),
    subscriberHeadline: z.string().optional(),
    subscriberBody: z.string().optional(),
    nonSubscriberHeadline: z.string().optional(),
    nonSubscriberBody: z.string().optional(),
  }).optional(),
});

export type ValidatedBlogPost = z.infer<typeof BlogPostSchema>;

// ── User Preferences (from /api/user-prefs) ────────────────────

export const UserPreferencesSchema = z.object({
  userId: z.string().optional(),
  savedPosts: z.array(z.string()).default([]),
  followedClubs: z.array(z.string()).default([]),
  followedPlayers: z.array(z.string()).default([]),
  followedTags: z.array(z.string()).default([]),
  seenAlerts: z.array(z.string()).default([]),
  fanClub: z.object({
    name: z.string(),
    logoUrl: z.string().nullable(),
    league: z.string().optional(),
  }).nullable().default(null),
  newsletterOptIn: z.boolean().default(false),
  readingHistory: z.array(z.object({
    postId: z.string(),
    viewedAt: z.number(),
  })).default([]),
});

export type ValidatedUserPreferences = z.infer<typeof UserPreferencesSchema>;

// ── Transfer Entry (from site settings) ────────────────────────

export const TransferEntrySchema = z.object({
  player: z.string(),
  from: z.string().optional(),
  to: z.string().optional(),
  fee: z.string().optional(),
  window: z.string().optional(),
  window_type: z.string().optional(),
  season: z.string().optional(),
  tm_url: z.string().optional(),
  fpl_id: z.number().nullable().optional(),
  performance: z.string().nullable().optional(),
});

// ── Helpers ────────────────────────────────────────────────────

/**
 * Safely parse data with a Zod schema. Returns the parsed data on success,
 * or the provided fallback on failure (logging the error in dev).
 */
export function safeParse<T>(schema: z.ZodType<T>, data: unknown, fallback: T): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  if (typeof window !== "undefined" && window.location?.hostname === "localhost") {
    console.warn("[Zod] Validation failed, using fallback:", result.error.issues);
  }
  return fallback;
}

/**
 * Safely parse an array: filters out invalid items instead of rejecting everything.
 */
export function safeParseArray<T>(schema: z.ZodType<T>, data: unknown): T[] {
  if (!Array.isArray(data)) return [];
  const results: T[] = [];
  for (const item of data) {
    const r = schema.safeParse(item);
    if (r.success) results.push(r.data);
  }
  return results;
}
