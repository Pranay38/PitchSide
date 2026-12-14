import type { VercelRequest, VercelResponse } from "@vercel/node";
import { limitRequest, type LimitResult } from "./upstashLimiter";

// ────────────────────────────────────────────────────────────
// Upstash Redis rate limiting for the consolidated sys handler.
// Distributed across instances; fails open immediately when Redis is
// unavailable (see upstashLimiter.ts).
//
// Requires env vars:
//   UPSTASH_REDIS_REST_URL
//   UPSTASH_REDIS_REST_TOKEN
// ────────────────────────────────────────────────────────────

/**
 * Extract client IP from Vercel request headers.
 */
function getClientIP(req: VercelRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0].trim();
  }
  return req.headers["x-real-ip"] as string || "unknown";
}

/** Sets rate-limit headers and sends 429 when over the limit. Returns true if blocked. */
function enforce(res: VercelResponse, result: LimitResult | null): boolean {
  if (!result) return false;
  res.setHeader("X-RateLimit-Limit", result.limit.toString());
  res.setHeader("X-RateLimit-Remaining", result.remaining.toString());
  res.setHeader("X-RateLimit-Reset", result.reset.toString());
  if (result.success) return false;
  res.status(429).json({
    error: "Too many requests",
    retryAfter: Math.ceil((result.reset - Date.now()) / 1000),
  });
  return true;
}

/**
 * Apply rate limiting to a request (30 per 60 s per IP). Returns true if the request should be BLOCKED.
 * Fails open if Upstash is not configured or unavailable.
 */
export async function applyRateLimit(
  req: VercelRequest,
  res: VercelResponse,
  /** Optional identifier override (e.g., "error-log:1.2.3.4") */
  identifier?: string
): Promise<boolean> {
  return enforce(res, await limitRequest("pitchside:ratelimit", 30, "60 s", identifier || getClientIP(req)));
}

/**
 * Stricter rate limiter for sensitive endpoints (e.g., error-log, auth).
 * 10 requests per 60 seconds.
 */
export async function applyStrictRateLimit(
  req: VercelRequest,
  res: VercelResponse
): Promise<boolean> {
  return enforce(res, await limitRequest("pitchside:strict", 10, "60 s", getClientIP(req)));
}
