import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/server-data";
import { decodeDataImage } from "../../../../../server/lib/mediaUrls";

const COLLECTIONS: Record<string, string> = { post: "posts", story: "stories" };

// Serves a post's or story's uploaded cover image as a real image file. The
// URL carries a content hash (?v=), so it can be cached for a year.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ kind: string; id: string }> },
) {
  const { kind, id } = await params;
  const collectionName = COLLECTIONS[kind];
  if (!collectionName || !id) return new NextResponse("Not found", { status: 404 });

  try {
    const { db } = await connectToDatabase();
    const doc = await db
      .collection(collectionName)
      .findOne({ $or: [{ id }, { _id: id as any }] }, { projection: { coverImage: 1 } });
    const cover = typeof doc?.coverImage === "string" ? doc.coverImage : "";
    if (cover.startsWith("http://") || cover.startsWith("https://")) {
      return NextResponse.redirect(cover, 308);
    }
    const image = decodeDataImage(cover);
    if (!image) return new NextResponse("Not found", { status: 404 });
    return new NextResponse(new Uint8Array(image.body), {
      headers: {
        "Content-Type": image.type,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("media route failed", error);
    return new NextResponse("Unavailable", { status: 503 });
  }
}
