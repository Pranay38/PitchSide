import { afterEach, beforeEach, it, expect, vi } from "vitest";
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("REDDIT_CLIENT_ID", "fixture-id");
  vi.stubEnv("REDDIT_CLIENT_SECRET", "fixture-secret");
  vi.stubEnv("REDDIT_USER_AGENT", "web:test:1.0 (by /u/test)");
  vi.stubEnv("REDDIT_ACCESS_TOKEN", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
function listing(id: string) {
  return Response.json({
    data: {
      children: [
        null,
        {
          data: {
            title: "Test",
            permalink: "/r/soccer/comments/" + id + "/",
            created_utc: 123,
            score: 5,
            num_comments: 10,
            upvote_ratio: 0.6,
          },
        },
      ],
    },
  });
}
it("exchanges approved app credentials, merges the two listings and renews the token before expiry", async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn(async (url: string) =>
    url.endsWith("access_token")
      ? Response.json({ access_token: "mock-token", expires_in: 3600 })
      : listing("abc"),
  );
  vi.stubGlobal("fetch", fetcher);
  const { redditFeed } = await import("../server/lib/reddit");
  const [a, b] = await Promise.all([redditFeed(), redditFeed()]);
  expect(a).toEqual(b);
  expect(a.threads).toHaveLength(1);
  expect(a.state).toBe("ready");
  expect(JSON.stringify(a)).not.toContain("mock-token");
  expect(fetcher).toHaveBeenCalledTimes(3);
  expect(fetcher).toHaveBeenCalledWith(
    "https://www.reddit.com/api/v1/access_token",
    expect.objectContaining({
      method: "POST",
      body: "grant_type=client_credentials",
      redirect: "error",
    }),
  );
  for (const order of ["hot", "new"])
    expect(fetcher).toHaveBeenCalledWith(
      expect.stringContaining("/" + order + "?"),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer mock-token",
        }),
      }),
    );
  await redditFeed();
  expect(fetcher).toHaveBeenCalledTimes(5);
  vi.advanceTimersByTime(3550000);
  await redditFeed();
  expect(fetcher).toHaveBeenCalledTimes(8);
});
it("does not retry before Retry-After", async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn(
    async () =>
      new Response(null, { status: 429, headers: { "Retry-After": "300" } }),
  );
  vi.stubGlobal("fetch", fetcher);
  const { redditFeed } = await import("../server/lib/reddit");
  expect((await redditFeed()).state).toBe("limited");
  vi.advanceTimersByTime(290000);
  await redditFeed();
  expect(fetcher).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(11000);
  await redditFeed();
  expect(fetcher).toHaveBeenCalledTimes(2);
});
it("keeps a healthy listing when the other is down", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.endsWith("access_token")
        ? Response.json({ access_token: "mock-token", expires_in: 3600 })
        : url.includes("/hot?")
          ? listing("xyz")
          : new Response(null, { status: 503 }),
    ),
  );
  const { redditFeed } = await import("../server/lib/reddit");
  const r = await redditFeed();
  expect(r.threads).toHaveLength(1);
  expect(r.notice).toMatch(/partial/);
});
it("does not send credentials with an incomplete configuration", async () => {
  vi.stubEnv("REDDIT_CLIENT_SECRET", "");
  const mock = vi.fn();
  vi.stubGlobal("fetch", mock);
  const { redditFeed } = await import("../server/lib/reddit");
  expect((await redditFeed()).state).toBe("setup");
  expect(mock).not.toHaveBeenCalled();
});
