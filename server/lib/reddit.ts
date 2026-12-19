import { redditRows, subs, type Thread } from "../../src/app/lib/redditRadar";

type Feed = {
  threads: Thread[];
  notice: string;
  state: "ready" | "setup" | "limited" | "unavailable";
  retryAt?: number;
};
let bearer: { token: string; until: number } | undefined;
let blockedUntil = 0;
let pending: Promise<Feed> | undefined;

const options = { cache: "no-store", redirect: "error" } as const;
function unavailable(): Feed {
  return {
    state: "unavailable",
    threads: [],
    notice:
      "Reddit did not return a feed. Check the approved app credentials or import a link below.",
  };
}
function limited(response?: Response): Feed {
  if (response) {
    const wait =
      Number(response.headers?.get("retry-after")) ||
      Number(response.headers?.get("x-ratelimit-reset")) ||
      900;
    blockedUntil = Math.max(
      blockedUntil,
      Date.now() + Math.max(60, wait) * 1000,
    );
  }
  return {
    state: "limited",
    threads: [],
    retryAt: blockedUntil,
    notice:
      "Reddit rate limit reached. Automatic checks will resume after the cooldown.",
  };
}
async function load(): Promise<Feed> {
  const {
    REDDIT_ACCESS_TOKEN: legacy,
    REDDIT_USER_AGENT: agent,
    REDDIT_CLIENT_ID: id,
    REDDIT_CLIENT_SECRET: secret,
  } = process.env;
  if (!agent || (!(id && secret) && !legacy))
    return {
      state: "setup",
      threads: [],
      notice:
        "Automatic discovery awaits Reddit approval and app credentials. Manual import is available.",
    };
  if (blockedUntil > Date.now()) return limited();
  try {
    let token = legacy;
    if (id && secret) {
      if (!bearer || bearer.until <= Date.now()) {
        const auth = await fetch("https://www.reddit.com/api/v1/access_token", {
          ...options,
          method: "POST",
          headers: {
            "User-Agent": agent,
            Authorization:
              "Basic " + Buffer.from(id + ":" + secret).toString("base64"),
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: "grant_type=client_credentials",
          signal: AbortSignal.timeout(5000),
        });
        if (auth.status === 429) return limited(auth);
        if (!auth.ok) return unavailable();
        const result = await auth.json();
        if (typeof result?.access_token !== "string" || !result.access_token)
          return unavailable();
        bearer = {
          token: result.access_token,
          until:
            Date.now() +
            Math.max(0, Number(result.expires_in || 0) - 90) * 1000,
        };
      }
      token = bearer.token;
    }
    const headers = { Authorization: "Bearer " + token, "User-Agent": agent };
    const results = await Promise.allSettled(
      ["hot", "new"].map(async (order) => {
        const response = await fetch(
          "https://oauth.reddit.com/r/" +
            subs.join("+") +
            "/" +
            order +
            "?limit=100&raw_json=1",
          { ...options, headers, signal: AbortSignal.timeout(6500) },
        );
        if (response.status === 429) limited(response);
        if (response.status === 401) bearer = undefined;
        if (!response.ok) throw Error("Reddit unavailable");
        const children = (await response.json())?.data?.children;
        if (!Array.isArray(children)) throw Error("Invalid listing");
        return redditRows(children);
      }),
    );
    if (blockedUntil > Date.now()) return limited();
    const lists = results.flatMap((r) =>
      r.status === "fulfilled" ? [r.value] : [],
    );
    if (!lists.length) return unavailable();
    const threads = Array.from(
      new Map(lists.flat().map((t) => [t.url, t])).values(),
    );
    return {
      threads,
      state: "ready",
      notice:
        lists.length < 2
          ? "One Reddit listing was unavailable. Showing partial results."
          : threads.length
            ? ""
            : "No eligible discussions returned.",
    };
  } catch {
    return unavailable();
  }
}
// Coalesce overlapping admin requests. Only the app token and cooldown survive a request.
export function redditFeed() {
  if (!pending)
    pending = load().finally(() => {
      pending = undefined;
    });
  return pending;
}
