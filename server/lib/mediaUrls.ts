import { createHash } from "crypto";

// Cover images uploaded in the editor are stored as base64 data URIs. Sent
// inline, they made the homepage and feeds several megabytes. These helpers
// swap them for a small, long-cached URL served by app/api/media.

export type MediaKind = "post" | "story";

export function isDataImage(value: unknown): value is string {
  return typeof value === "string" && value.startsWith("data:image/");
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
