import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { connectToDatabase } from "@/lib/server-data";

const NO_STORE = { "Cache-Control": "private, no-store, max-age=0, must-revalidate" };

/**
 * Newsletter status for the signed-in account. It is based only on the
 * account's own verified email, never a browser cookie, so a shared laptop
 * doesn't show "subscribed" to someone signed out or on another account.
 */
export async function GET() {
  try {
    const user = await currentUser();
    const emails = (user?.emailAddresses || [])
      .filter((address) => address.verification?.status === "verified")
      .map((address) => address.emailAddress.trim().toLowerCase());
    if (emails.length === 0) {
      return NextResponse.json({ subscribed: false }, { headers: NO_STORE });
    }

    const { db } = await connectToDatabase();
    const subscriber = await db.collection("subscribers").findOne(
      { email: { $in: emails }, status: { $ne: "unsubscribed" } },
      { projection: { _id: 1 } },
    );
    return NextResponse.json({ subscribed: Boolean(subscriber) }, { headers: NO_STORE });
  } catch (error) {
    console.error("newsletter status failed", error);
    return NextResponse.json({ subscribed: false }, { status: 503, headers: NO_STORE });
  }
}
