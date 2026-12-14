import { beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../pages/api/posts";
import { connectToDatabase } from "../_api/_db";
import { hasAdminAuth } from "../server/utils/security";

vi.mock("../_api/_db", () => ({ connectToDatabase: vi.fn() }));
vi.mock("../server/utils/security", () => ({
    applyCors: vi.fn(), checkRateLimit: () => true, hasAdminAuth: vi.fn(), requireAuth: vi.fn(),
}));
vi.mock("../server/lib/postNotifications", () => ({ isPostLive: vi.fn(), notifySubscribersAboutPost: vi.fn() }));

const records = [
    { id: "live", title: "Live", content: "x".repeat(5 * 1024 * 1024) },
    { id: "draft", title: "Draft", isDraft: true, content: "draft body" },
];

function mockDb() {
    const aggregate = vi.fn((pipeline: any[]) => ({
        toArray: async () => {
            const exclusions = pipeline.find((stage) => stage.$project)?.$project || {};
            return records.map((post) => Object.fromEntries(Object.entries(post).filter(([key]) => exclusions[key] !== 0)));
        },
    }));
    const findOne = vi.fn(async (filter: any) => records.find((post) => filter.$or.some((f: any) => f.id === post.id)) || null);
    vi.mocked(connectToDatabase).mockResolvedValue({ db: { collection: () => ({ aggregate, findOne }) } } as any);
}

const response = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn(), setHeader: vi.fn() }) as any;

describe("admin post list", () => {
    beforeEach(() => mockDb());

    it("lists drafts for admins as small summaries without article bodies", async () => {
        vi.mocked(hasAdminAuth).mockResolvedValue(true);
        const res = response();
        await handler({ method: "GET", query: { summary: "1", drafts: "1" } } as any, res);
        const posts = res.json.mock.calls[0][0];
        expect(posts.map((post: any) => post.id)).toEqual(["live", "draft"]);
        expect(posts.every((post: any) => post.content === undefined)).toBe(true);
    });

    it("never lists drafts for visitors, even when they ask", async () => {
        vi.mocked(hasAdminAuth).mockResolvedValue(false);
        const res = response();
        await handler({ method: "GET", query: { summary: "1", drafts: "1" } } as any, res);
        expect(res.json.mock.calls[0][0].map((post: any) => post.id)).toEqual(["live"]);
    });

    it("returns one full post by id, and hides drafts from visitors", async () => {
        vi.mocked(hasAdminAuth).mockResolvedValue(true);
        const admin = response();
        await handler({ method: "GET", query: { id: "draft" } } as any, admin);
        expect(admin.json.mock.calls[0][0]).toMatchObject({ id: "draft", content: "draft body" });

        vi.mocked(hasAdminAuth).mockResolvedValue(false);
        const visitor = response();
        await handler({ method: "GET", query: { id: "draft" } } as any, visitor);
        expect(visitor.status).toHaveBeenCalledWith(404);
    });
});
