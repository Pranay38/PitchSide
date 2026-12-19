import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const limit = vi.fn();
const redisOptions: unknown[] = [];

vi.mock("@upstash/redis", () => ({
  Redis: class {
    constructor(opts: unknown) {
      redisOptions.push(opts);
    }
  },
}));
vi.mock("@upstash/ratelimit", () => {
  class Ratelimit {
    static slidingWindow() {
      return {};
    }
    limit = limit;
  }
  return { Ratelimit };
});

import { __resetUpstashLimiterForTests, limitRequest } from "../server/lib/upstashLimiter";

describe("limitRequest", () => {
  beforeEach(() => {
    process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
    __resetUpstashLimiterForTests();
    limit.mockReset();
    redisOptions.length = 0;
  });
  afterEach(() => vi.useRealTimers());

  it("creates the Redis client with retries off", async () => {
    limit.mockResolvedValue({ success: true, limit: 30, remaining: 29, reset: 0 });
    await limitRequest("p", 30, "60 s", "1.2.3.4");
    expect(redisOptions[0]).toMatchObject({ retry: { retries: 0 } });
  });

  it("returns the limiter's verdict when Redis answers", async () => {
    limit.mockResolvedValue({ success: false, limit: 30, remaining: 0, reset: 123 });
    expect(await limitRequest("p", 30, "60 s", "1.2.3.4")).toMatchObject({ success: false });
  });

  it("allows at once when Redis fails, then skips Redis for 60 s", async () => {
    vi.useFakeTimers();
    limit.mockRejectedValue(new Error("getaddrinfo ENOTFOUND"));
    expect(await limitRequest("p", 30, "60 s", "1.2.3.4")).toBeNull();
    expect(await limitRequest("p", 30, "60 s", "1.2.3.4")).toBeNull();
    expect(limit).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(61_000);
    limit.mockResolvedValue({ success: true, limit: 30, remaining: 29, reset: 0 });
    expect(await limitRequest("p", 30, "60 s", "1.2.3.4")).toMatchObject({ success: true });
  });

  it("treats a timed-out check as unavailable", async () => {
    limit.mockResolvedValue({ success: true, limit: 30, remaining: 30, reset: 0, reason: "timeout" });
    expect(await limitRequest("p", 30, "60 s", "1.2.3.4")).toBeNull();
    expect(await limitRequest("p", 30, "60 s", "1.2.3.4")).toBeNull();
    expect(limit).toHaveBeenCalledTimes(1);
  });

  it("does nothing when Upstash is not configured", async () => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    __resetUpstashLimiterForTests();
    expect(await limitRequest("p", 30, "60 s", "1.2.3.4")).toBeNull();
    expect(limit).not.toHaveBeenCalled();
  });
});
