import type { BlogPost } from "../data/posts";

export const outcomes = [
  "Pending",
  "Correct",
  "Partly correct",
  "Wrong",
  "Too early to judge",
] as const;
export const series = [
  "The Verdict",
  "Football, Explained",
  "The Tactical Autopsy",
  "The Football Files",
  "The Counterfactual",
];
export interface Edition {
  reel?: string;
  x?: string;
  reelDate?: string;
  substack?: string;
  correction?: string;
  prediction?: string;
  reviewDate?: string;
  outcome?: (typeof outcomes)[number];
  explanation?: string;
  topic?: string;
}

export function channelUrl(value: unknown, channel: "reel" | "x" | "substack") {
  if (typeof value !== "string") return "";
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port)
      return "";
    if (channel === "reel") {
      if (
        !/^(www\.)?instagram\.com$/.test(url.hostname) ||
        !/^\/(?:thetouchlinedribble\/)?reel\/[\w-]+\/?$/.test(url.pathname)
      )
        return "";
    } else if (channel === "x") {
      if (
        !/^(www\.)?(x|twitter)\.com$/.test(url.hostname) ||
        !/^\/\w+\/status\/\d+\/?$/.test(url.pathname)
      )
        return "";
    } else if (
      !/^(?:[\w-]+\.)?substack\.com$/.test(url.hostname) ||
      !/^\/(?:@[^/]+\/)?p\/[\w-]+\/?$/.test(url.pathname)
    )
      return "";
    return url.origin + url.pathname;
  } catch {
    return "";
  }
}

export function articlePath(
  post: Pick<BlogPost, "id" | "slug">,
  source?: "instagram" | "x" | "substack",
) {
  const path = "/post/" + encodeURIComponent(post.slug || post.id);
  if (!source) return path;
  const params = new URLSearchParams({
    utm_source: source,
    utm_medium: source === "substack" ? "email" : "social",
    utm_campaign: "matchday",
    utm_content: post.id,
  });
  return path + "?" + params;
}

export const topics = [
  {
    key: "transfers",
    title: "Transfers & contracts",
    match: /transfer|signing|contract|loan|squad building|release clause/i,
  },
  {
    key: "finance",
    title: "Football finance",
    match: /financ|amortisation|profit|revenue|spending|\bPSR\b|\bFFP\b/i,
  },
  {
    key: "rules",
    title: "Rules & competitions",
    match:
      /rule|offside|referee|competition|\bVAR\b|champions league|uefa|cup.tied/i,
  },
  {
    key: "history",
    title: "History & culture",
    match: /histor|legacy|rivalr|retire|counterfactual|football files/i,
  },
  {
    key: "tactics",
    title: "Tactics & analysis",
    match:
      /tactic|formation|goalkeeper|pressing|midfield|stats|analysis|low block/i,
  },
];
export function topicFor(post: BlogPost) {
  const label = [
    post.title,
    post.category,
    post.seriesName,
    ...(post.tags || []),
  ].join(" ");
  return (
    topics.find((t) => t.key === post.edition?.topic) ||
    topics.find((t) => t.match.test(label))
  );
}

export function publicPrediction(edition?: Edition) {
  return !!(
    edition?.prediction?.trim() &&
    /^\d{4}-\d{2}-\d{2}$/.test(edition.reviewDate || "") &&
    (!edition.outcome ||
      edition.outcome === "Pending" ||
      (outcomes.includes(edition.outcome) && edition.explanation?.trim()))
  );
}

export function editionError(e: Edition) {
  if (e.x && !channelUrl(e.x, "x")) return "Use a public X post URL.";
  if (e.reel && !channelUrl(e.reel, "reel"))
    return "Use a public Instagram Reel link.";
  if (e.substack && !channelUrl(e.substack, "substack"))
    return "Use a public Substack article link.";
  if (e.prediction?.trim() && !publicPrediction(e))
    return "Choose a review date and explain any verdict on your prediction.";
  return "";
}

export function reviewDue(p: BlogPost, today: string) {
  return !!(
    p.edition?.prediction &&
    p.edition.reviewDate &&
    p.edition.reviewDate <= today &&
    (!p.edition.outcome ||
      ["Pending", "Too early to judge"].includes(p.edition.outcome))
  );
}
