import { metricSchema, type Metric } from "../../src/app/lib/socialMetrics";
import { openBriefDraft } from "../lib/briefDraft";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { connectToDatabase } from "../_db";
import { checkOrigin, requireAuth } from "../utils/security";
import { briefSchema, type Brief } from "../../src/app/lib/desk";
export default async function newsroom(
  req: VercelRequest,
  res: VercelResponse,
) {
  res.setHeader("Cache-Control", "private, no-store");
  if (!checkOrigin(req, res) || !(await requireAuth(req, res))) return;
  if (!["GET", "POST", "DELETE"].includes(req.method || ""))
    return res.status(405).json({ error: "Method not allowed" });
  try {
    if (req.method === "GET" && req.query?.action === "reddit") {
      const { redditFeed } = await import("../lib/reddit");
      return res.status(200).json(await redditFeed());
    }
    const { db } = await connectToDatabase();
    if (req.query?.action === "metrics") {
      const metrics = db.collection<Metric & { _id: string }>(
        "private_social_results",
      );
      if (req.method !== "GET") {
        const parsed = metricSchema.safeParse(req.body);
        if (!parsed.success)
          return res
            .status(400)
            .json({ error: "Check post details and counts." });
        const row = parsed.data;
        if (req.method === "DELETE") await metrics.deleteOne({ _id: row.id });
        else await metrics.replaceOne({ _id: row.id }, row, { upsert: true });
      }
      const rows = await metrics
        .find({}, { projection: { _id: 0 } })
        .sort({ date: -1 })
        .toArray();
      return res.status(200).json({ rows });
    }
    const desk = db.collection<Brief & { _id: string; updatedAt: Date }>(
      "private_newsroom",
    );
    if (req.method === "GET") {
      if (typeof req.query?.brief === "string") {
        const item = await desk.findOne(
          { _id: req.query.brief },
          { projection: { _id: 0, updatedAt: 0 } },
        );
        return res.status(200).json({ item });
      }
      const items = await desk
        .find({}, { projection: { _id: 0, updatedAt: 0 } })
        .sort({ updatedAt: -1 })
        .toArray();
      return res.status(200).json({ items });
    }
    if (req.method === "POST" && req.query?.action === "draft") {
      const reference = briefSchema
        .pick({ id: true, version: true })
        .safeParse(req.body);
      if (!reference.success)
        return res.status(400).json({ error: "Save your brief first." });
      const brief = await desk.findOne({
        _id: reference.data.id,
        version: reference.data.version,
      });
      if (!brief)
        return res.status(409).json({
          error: "This brief changed. Reopen it before creating a draft.",
        });
      const post = await openBriefDraft(db, brief);
      if (!post.isDraft || post.publishAt)
        return res.status(409).json({
          error:
            "The linked article is already published or scheduled. Open it from Posts.",
        });
      return res.status(200).json({ post });
    }
    const parsed = (
      req.method === "DELETE"
        ? briefSchema.pick({ id: true, version: true })
        : briefSchema
    ).safeParse(req.body);
    if (!parsed.success)
      return res
        .status(400)
        .json({ error: "Check the title, dates and source URLs." });
    const { id, version } = parsed.data;
    const filter = { _id: id, version };
    const conflict = () =>
      res.status(409).json({
        error:
          "This brief changed elsewhere. Copy your edits before reloading.",
      });
    if (req.method === "DELETE") {
      if (!(await desk.deleteOne(filter)).deletedCount) return conflict();
      return res.status(200).json({ ok: true });
    }
    const item = { ...briefSchema.parse(req.body), version: version + 1 };
    const doc = { ...item, _id: id, updatedAt: new Date() };
    if (version === 0) await desk.insertOne(doc);
    else if (!(await desk.replaceOne(filter, doc)).matchedCount)
      return conflict();
    return res.status(200).json({ item });
  } catch (e) {
    if ((e as { code?: number }).code === 11000)
      return res
        .status(409)
        .json({ error: "Brief already saved. Reload before editing." });
    return res
      .status(503)
      .json({ error: "Newsroom unavailable. Please retry." });
  }
}
