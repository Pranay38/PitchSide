import { createHash } from "crypto";

// Cover images uploaded in the editor are stored as base64 data URIs. Sent
// inline, they made the homepage and feeds several megabytes. These helpers
// swap them for a small, long-cached URL served by app/api/media.

export type MediaKind = "post" | "story";

// Short stand-in for an inline cover, computed inside MongoDB by
// findListWithCoverRefs so list queries never transfer the image bytes.
const COVER_REF_PREFIX = "data-ref:";

export function isDataImage(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (value.startsWith("data:image/") || value.startsWith(COVER_REF_PREFIX))
  );
}

/**
 * Finds documents for a listing, sorted newest first, with `exclude` fields
 * left out and any inline coverImage replaced by a short reference (its
 * length plus last 32 characters). The full image is fetched only by the
 * media route.
 */
export async function findListWithCoverRefs(
  collection: { aggregate: (pipeline: object[]) => { toArray: () => Promise<any[]> } },
  match: object,
  exclude: string[],
  sort: Record<string, 1 | -1> = { _id: -1 },
): Promise<any[]> {
  const cover = { $ifNull: ["$coverImage", ""] };
  const length = { $strLenCP: cover };
  return collection
    .aggregate([
      { $match: match },
      { $sort: sort },
      ...(exclude.length ? [{ $project: Object.fromEntries(exclude.map((field) => [field, 0])) }] : []),
      {
        $set: {
          coverImage: {
            $cond: [
              { $eq: [{ $substrCP: [cover, 0, 11] }, "data:image/"] },
              {
                $concat: [
                  COVER_REF_PREFIX,
                  { $toString: length },
                  ":",
                  { $substrCP: [cover, { $max: [0, { $subtract: [length, 32] }] }, 32] },
                ],
              },
              "$coverImage",
            ],
          },
        },
      },
    ])
    .toArray();
}

export function mediaUrl(kind: MediaKind, id: string, dataUri: string): string {
  const version = createHash("sha1").update(dataUri).digest("hex").slice(0, 12);
  return `/api/media/${kind}/${encodeURIComponent(id)}?v=${version}`;
}

/** Returns a copy with an inline coverImage replaced by its media URL. */
export function withCoverUrl<T extends { id?: string; coverImage?: unknown }>(
  kind: MediaKind,
  item: T,
): T {
  if (!item.id || !isDataImage(item.coverImage)) return item;
  return { ...item, coverImage: mediaUrl(kind, item.id, item.coverImage) };
}

// Raster formats only: an SVG served from our own origin could run script.
const SAFE_TYPES = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif", "image/avif"]);

export function decodeDataImage(dataUri: string): { type: string; body: Buffer } | null {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]*)$/i.exec(dataUri);
  if (!match || !SAFE_TYPES.has(match[1].toLowerCase())) return null;
  return { type: match[1].toLowerCase(), body: Buffer.from(match[2], "base64") };
}
