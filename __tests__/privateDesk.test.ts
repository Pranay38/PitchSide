import { describe, it, expect, vi, beforeEach } from "vitest";
import { agenda, newBrief, briefSchema } from "../src/app/lib/desk";
import handler from "../server/endpoints/newsroom";
const mocks = vi.hoisted(() => ({
  getToken: vi.fn(),
  collection: vi.fn(),
  insertOne: vi.fn(),
  replaceOne: vi.fn(),
  deleteOne: vi.fn(),
}));
vi.mock("next-auth/jwt", () => ({ getToken: mocks.getToken }));
vi.mock("../server/_db", () => ({
  connectToDatabase: async () => ({ db: { collection: mocks.collection } }),
}));
async function run(
  method: string,
  body?: unknown,
  headers: Record<string, string> = { "x-csrf-token": "1" },
) {
  const res = {
    setHeader: vi.fn(),
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  };
  await handler({ method, body, headers, cookies: {} } as any, res as any);
  return res;
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.collection.mockReturnValue(mocks);
  mocks.getToken.mockResolvedValue({});
});
describe("private editorial desk", () => {
  it.each(["GET", "POST", "DELETE"])(
    "blocks anonymous %s before opening storage",
    async (method) => {
      mocks.getToken.mockResolvedValue(null);
      const res = await run(method);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.setHeader).toHaveBeenCalledWith(
        "Cache-Control",
        "private, no-store",
      );
      expect(mocks.collection).not.toHaveBeenCalled();
    },
  );
  it("requires CSRF protection and rejects other origins", async () => {
    expect(
      (await run("POST", newBrief("Test"), {})).status,
    ).toHaveBeenCalledWith(403);
    expect(
      (
        await run("POST", newBrief("Test"), {
          origin: "https://example.org",
          "x-csrf-token": "1",
        })
      ).status,
    ).toHaveBeenCalledWith(403);
    expect(mocks.collection).not.toHaveBeenCalled();
  });
  it("keeps private notes away from posts and strips extra fields", async () => {
    const b = newBrief("A question");
    await run("POST", { ...b, notes: "Match notes", isDraft: false });
    expect(mocks.collection).toHaveBeenCalledWith("private_newsroom");
    const doc = mocks.insertOne.mock.calls[0][0];
    expect(doc).toMatchObject({ _id: b.id, version: 1, notes: "Match notes" });
    expect(doc).not.toHaveProperty("isDraft");
  });
  it("does not overwrite or delete a newer version", async () => {
    mocks.replaceOne.mockResolvedValue({ matchedCount: 0 });
    mocks.deleteOne.mockResolvedValue({ deletedCount: 0 });
    const b = { ...newBrief("Title"), version: 2 };
    for (const method of ["POST", "DELETE"])
      expect((await run(method, b)).status).toHaveBeenCalledWith(409);
    expect(mocks.replaceOne.mock.calls[0][0]).toEqual({
      _id: b.id,
      version: 2,
    });
    expect(mocks.deleteOne).toHaveBeenCalledWith({ _id: b.id, version: 2 });
  });
  it("rejects script URLs and impossible dates", () => {
    const b = newBrief("Question", "javascript:alert(1)");
    expect(briefSchema.safeParse(b).success).toBe(false);
    b.sources = "https://example.org";
    b.dates.Website = "2026-02-31";
    expect(briefSchema.safeParse(b).success).toBe(false);
  });
  it("orders planned dates and skips archive entries", () => {
    const b = newBrief("Derby");
    b.dates.Instagram = "2027-01-02";
    b.dates.X = "2027-01-01";
    expect(
      agenda([b, { ...b, stage: "Archived" }]).map((v) => v.channel),
    ).toEqual(["X", "Instagram"]);
  });
});
