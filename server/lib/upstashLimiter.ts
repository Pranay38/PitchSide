import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// ────────────────────────────────────────────────────────────
// Shared Upstash rate limiting that never slows a request down.
//
// The Upstash client retries 5 times with exponential backoff by default
// (~4.3 s before giving up). With Redis unreachable, every API request
// waited that long once per limiter before failing open. Here:
//   - no retries, and Ratelimit's own 500 ms timeout (it then allows);
//   - after any error, Redis is skipped for 60 s (fail open at once).
// ────────────────────────────────────────────────────────────

const TIMEOUT_MS = 500;
const SKIP_AFTER_ERROR_MS = 60_000;

let redis: Redis | null | undefined;
let skipUntil = 0;
const limiters = new Map<string, Ratelimit>();

function getRedis(): Redis | null {
  if (redis !== undefined) return redis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    console.warn("[rateLimit] UPSTASH env vars missing — rate limiting disabled");
    redis = null;
  } else {
    redis = new Redis({ url, token, retry: { retries: 0 } });
  }
  return redis;
}

export interface LimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

/**
 * Count one request for `identifier` against `requests` per `window`.
 * Returns null when limiting is unavailable (not configured, Redis down
 * or slow): callers should then allow the request.
 */
export async function limitRequest(
  prefix: string,
  requests: number,
  window: `${number} s`,
  identifier: string,
): Promise<LimitResult | null> {
  const client = getRedis();
  if (!client || Date.now() < skipUntil) return null;

  let limiter = limiters.get(prefix);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: client,
      limiter: Ratelimit.slidingWindow(requests, window),
      prefix,
      timeout: TIMEOUT_MS,
    });
    limiters.set(prefix, limiter);
  }

  try {
    const result = await limiter.limit(identifier);
    // Ratelimit resolves with reason "timeout" (and success) when Redis is slow.
    if (result.reason === "timeout") {
      skipUntil = Date.now() + SKIP_AFTER_ERROR_MS;
      return null;
    }
    return result;
  } catch (err) {
    skipUntil = Date.now() + SKIP_AFTER_ERROR_MS;
    console.error(`[rateLimit] Upstash unavailable, allowing requests for ${SKIP_AFTER_ERROR_MS / 1000}s:`, err);
    return null;
  }
}

/** Test hook. */
export function __resetUpstashLimiterForTests() {
  redis = undefined;
  skipUntil = 0;
  limiters.clear();
}
