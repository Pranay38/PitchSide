import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@clerk/nextjs/server", () => ({ currentUser: vi.fn() }));
vi.mock("@/lib/server-data", () => ({ connectToDatabase: vi.fn() }));

import { currentUser } from "@clerk/nextjs/server";
import { connectToDatabase } from "@/lib/server-data";
import { GET } from "../app/api/newsletter-status/route";

const findOne = vi.fn();

describe("account-based newsletter status", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(connectToDatabase).mockResolvedValue({ db: { collection: () => ({ findOne }) } } as any);
  });

  it("reports signed-out visitors as not subscribed without a database lookup", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);
    const body = await (await GET()).json();
    expect(body).toEqual({ subscribed: false });
    expect(findOne).not.toHaveBeenCalled();
  });

  it("checks only the account's verified emails", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      emailAddresses: [
        { emailAddress: "Reader@Example.com", verification: { status: "verified" } },
        { emailAddress: "other@example.com", verification: { status: "unverified" } },
      ],
    } as any);
    findOne.mockResolvedValue({ _id: "sub" });
    const body = await (await GET()).json();
    expect(body).toEqual({ subscribed: true });
    expect(findOne).toHaveBeenCalledWith(
      { email: { $in: ["reader@example.com"] }, status: { $ne: "unsubscribed" } },
      expect.anything(),
    );
  });

  it("reports a signed-in reader with no subscription as not subscribed", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      emailAddresses: [{ emailAddress: "new@example.com", verification: { status: "verified" } }],
    } as any);
    findOne.mockResolvedValue(null);
    expect(await (await GET()).json()).toEqual({ subscribed: false });
  });
});
