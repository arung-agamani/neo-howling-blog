/** @jest-environment node */
import { AutosavePost, GetNewerAutosave, hashContent } from "./PostAutosave";

const mockPrisma = {
    posts: { findUnique: jest.fn(), update: jest.fn() },
    postAutosaves: {
        findUnique: jest.fn(),
        upsert: jest.fn(),
        deleteMany: jest.fn(),
    },
};
jest.mock("@/utils/prisma", () => ({
    __esModule: true,
    get default() {
        return mockPrisma;
    },
}));
jest.mock("@/services/tagSync", () => ({
    normalizeTags: (tags: string[]) => tags.map((t) => t.trim().toLowerCase()),
    applyTagDiff: jest.fn(),
}));

const live = {
    id: "p1",
    title: "Live",
    description: "d",
    tags: ["a"],
    bannerUrl: null,
    blogContent: "<p>live</p>",
    blogContentDelta: null,
    isPublished: true,
    deletedAt: null,
    updatedAt: new Date("2026-01-01T00:00:00Z"),
};
const edited = {
    title: "Live",
    description: "d",
    tags: ["a"],
    blogContent: "<p>edited</p>",
    blogContentDelta: null,
};

beforeEach(() => jest.clearAllMocks());

describe("AutosavePost", () => {
    it("published post: writes the user's slot and never the live row", async () => {
        mockPrisma.posts.findUnique.mockResolvedValue(live);
        mockPrisma.postAutosaves.findUnique.mockResolvedValue(null);

        const res = await AutosavePost("p1", "u1", edited);

        expect(res).toMatchObject({ changed: true, target: "autosave" });
        expect(mockPrisma.postAutosaves.upsert).toHaveBeenCalledTimes(1);
        expect(mockPrisma.posts.update).not.toHaveBeenCalled();
    });

    it("draft: writes straight into the post row, not a slot", async () => {
        mockPrisma.posts.findUnique.mockResolvedValue({
            ...live,
            isPublished: false,
        });
        mockPrisma.posts.update.mockResolvedValue({ updatedAt: new Date() });

        const res = await AutosavePost("p1", "u1", edited);

        expect(res).toMatchObject({ changed: true, target: "post" });
        expect(mockPrisma.posts.update).toHaveBeenCalledTimes(1);
        expect(mockPrisma.postAutosaves.upsert).not.toHaveBeenCalled();
        // Slug, publish and trash state are not part of an autosave.
        const data = mockPrisma.posts.update.mock.calls[0][0].data;
        expect(data).not.toHaveProperty("link");
        expect(data).not.toHaveProperty("isPublished");
    });

    it("skips the write when content equals the stored post", async () => {
        mockPrisma.posts.findUnique.mockResolvedValue({
            ...live,
            isPublished: false,
        });
        const res = await AutosavePost("p1", "u1", {
            title: live.title,
            description: live.description,
            tags: live.tags,
            blogContent: live.blogContent,
            blogContentDelta: null,
        });
        expect(res.changed).toBe(false);
        expect(mockPrisma.posts.update).not.toHaveBeenCalled();
    });

    it("published post reverted to live content drops the slot", async () => {
        mockPrisma.posts.findUnique.mockResolvedValue(live);
        const res = await AutosavePost("p1", "u1", {
            title: live.title,
            description: live.description,
            tags: live.tags,
            blogContent: live.blogContent,
        });
        expect(res).toMatchObject({ changed: false, target: "post" });
        expect(mockPrisma.postAutosaves.deleteMany).toHaveBeenCalled();
        expect(mockPrisma.postAutosaves.upsert).not.toHaveBeenCalled();
    });

    it("does not rewrite an identical slot", async () => {
        mockPrisma.posts.findUnique.mockResolvedValue(live);
        mockPrisma.postAutosaves.findUnique.mockResolvedValue({
            contentHash: hashContent(edited),
            updatedAt: new Date(),
        });
        const res = await AutosavePost("p1", "u1", edited);
        expect(res).toMatchObject({ changed: false, target: "autosave" });
        expect(mockPrisma.postAutosaves.upsert).not.toHaveBeenCalled();
    });

    it("refuses trashed posts", async () => {
        mockPrisma.posts.findUnique.mockResolvedValue({ ...live, deletedAt: new Date("2026-01-05T00:00:00Z") });
        await expect(AutosavePost("p1", "u1", edited)).rejects.toMatchObject({
            code: "trashed",
        });
    });
});

describe("GetNewerAutosave", () => {
    it("hides an autosave that a later manual save superseded", async () => {
        mockPrisma.postAutosaves.findUnique.mockResolvedValue({
            updatedAt: new Date("2026-01-01T00:00:00Z"),
        });
        mockPrisma.posts.findUnique.mockResolvedValue({
            updatedAt: new Date("2026-01-02T00:00:00Z"),
        });
        expect(await GetNewerAutosave("p1", "u1")).toBeNull();
    });

    it("returns an autosave newer than the post", async () => {
        const slot = { updatedAt: new Date("2026-01-03T00:00:00Z") };
        mockPrisma.postAutosaves.findUnique.mockResolvedValue(slot);
        mockPrisma.posts.findUnique.mockResolvedValue({
            updatedAt: new Date("2026-01-02T00:00:00Z"),
        });
        expect(await GetNewerAutosave("p1", "u1")).toBe(slot);
    });
});
