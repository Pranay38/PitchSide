import { randomBytes } from "node:crypto";
import type { Db } from "mongodb";
import type { Brief } from "../../src/app/lib/desk";
import type { BlogPost } from "../../src/app/data/posts";
import { draftId } from "../../src/app/lib/desk";

export function initialDraft(brief: Brief): BlogPost {
  const id = draftId(brief.id);
  const text = brief.angle.trim();
  const content = text
    ? text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .split(/\r?\n\s*\n/)
        .map((p) => "<p>" + p.replace(/\r?\n/g, "<br>") + "</p>")
        .join("")
    : "";
  const base = brief.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90);
  return {
    id,
    title: brief.title,
    slug: (base || "article") + "-" + brief.id.slice(0, 8),
    seriesName: brief.series,
    content,
    format: "article",
    club: "General",
    tags: [],
    excerpt: "",
    coverImage: "",
    date: new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }),
    readTime:
      Math.max(1, Math.ceil(text.split(/\s+/).length / 238)) + " min read",
    isDraft: true,
    previewToken: randomBytes(12).toString("hex"),
  };
}

// A unique Mongo key makes retries and parallel opens safe, even across serverless instances.
export async function openBriefDraft(db: Db, brief: Brief) {
  const posts = db.collection<BlogPost & { _id: string }>("posts");
  const _id = draftId(brief.id);
  try {
    await posts.updateOne(
      { _id },
      { $setOnInsert: initialDraft(brief) },
      { upsert: true },
    );
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
  }
  const post = await posts.findOne({ _id }, { projection: { _id: 0 } });
  if (!post || post.id !== _id) throw new Error("Could not load linked post");
  return post;
}
