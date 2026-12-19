import { redditRows, subs } from "../../src/app/lib/redditRadar";
export async function redditFeed() {
  const { REDDIT_ACCESS_TOKEN: token, REDDIT_USER_AGENT: agent } = process.env;
  if (!token || !agent)
    return {
      threads: [],
      notice:
        "Live feed needs approved Reddit access. Open a subreddit and add a discussion below.",
    };
  try {
    const response = await fetch(
      "https://oauth.reddit.com/r/" +
        subs.join("+") +
        "/hot?limit=100&raw_json=1",
      {
        headers: { Authorization: "Bearer " + token, "User-Agent": agent },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(7000),
      },
    );
    if (response.ok) {
      const threads = redditRows((await response.json())?.data?.children);
      return {
        threads,
        notice: threads.length ? "" : "No eligible discussions returned.",
      };
    }
    if (response.status === 429)
      return {
        threads: [],
        notice: "Reddit rate limit reached. Try later or add links manually.",
      };
  } catch {}
  return {
    threads: [],
    notice:
      "Feed unavailable. Check Reddit access and token expiry, or add a discussion manually.",
  };
}
