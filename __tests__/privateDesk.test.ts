import { describe, it, expect, vi, beforeEach } from "vitest";
import { agenda, newBrief, briefSchema } from "../src/app/lib/desk";
import handler from "../server/endpoints/newsroom";
const mocks = vi.hoisted(() => ({
  getToken: vi.fn(),
  collection: vi.fn(),
  findOne: vi.fn(),
  updateOne: vi.fn(),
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
  query: Record<string, string> = {},
) {
  const res = {
    setHeader: vi.fn(),
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  };
  await handler(
    { method, body, headers, query, cookies: {} } as any,
    res as any,
  );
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
describe("brief to draft", () => {
  const brief = {
    ...newBrief("The spare full-back", "https://example.org", "original"),
    angle: "A & B\n\n<script>test</script>",
    version: 1,
    notes: "private detail",
  };
  const convert = () =>
    run(
      "POST",
      { id: brief.id, version: 1, isDraft: false, publishAt: "2027-01-01" },
      undefined,
      { action: "draft" },
    );
  it("uses the saved brief and inserts a private draft only once", async () => {
    let post: any;
    mocks.findOne.mockImplementation(async (filter) =>
      filter._id === brief.id ? brief : post,
    );
    mocks.updateOne.mockImplementation(async (filter, update, opts) => {
      expect(opts).toEqual({ upsert: true });
      expect(Object.keys(update)).toEqual(["$setOnInsert"]);
      expect(filter._id).toBe("desk-" + brief.id);
      post ??= update.$setOnInsert;
    });
    const result = await convert();
    expect(result.status).toHaveBeenCalledWith(200);
    expect(post).toMatchObject({
      title: brief.title,
      seriesName: brief.series,
      isDraft: true,
      content: "<p>A &amp; B</p><p>&lt;script&gt;test&lt;/script&gt;</p>",
    });
    expect(post.publishAt).toBeUndefined();
    expect(JSON.stringify(post)).not.toMatch(/private detail|example.org/);
    post.content = "Edited";
    expect((await convert()).json).toHaveBeenCalledWith({
      post: expect.objectContaining({ content: "Edited" }),
    });
    post.isDraft = false;
    expect((await convert()).status).toHaveBeenCalledWith(409);
  });
  it("rejects stale and signed-out requests before creating a post", async () => {
    mocks.findOne.mockResolvedValue(null);
    expect((await convert()).status).toHaveBeenCalledWith(409);
    mocks.getToken.mockResolvedValue(null);
    expect((await convert()).status).toHaveBeenCalledWith(403);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
});
