/** @jest-environment node */
import { CreatePost, SetPostPublished, UpdatePost } from "./Post";

const mockPrisma = {
    posts: {
        create: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
    },
    postAutosaves: { deleteMany: jest.fn() },
};
jest.mock("@/utils/prisma", () => ({
    __esModule: true,
    get default() {
        return mockPrisma;
    },
}));
jest.mock("@/services/tagSync", () => ({
    normalizeTags: (tags: string[]) => tags,
    applyTagDiff: jest.fn(),
}));

const ID = "665f00000000000000000001";

const stored = (extra: Record<string, unknown> = {}) => ({
    id: ID,
    title: "Hello World",
    link: "hello-world",
    previousLinks: [] as string[],
    publishedAt: null as Date | null,
    tags: [],
    deletedAt: null,
    ...extra,
});

/** The `data` of the last `posts.update` call. */
const lastUpdate = () => mockPrisma.posts.update.mock.calls.at(-1)?.[0].data;

beforeEach(() => {
    jest.clearAllMocks();
    mockPrisma.posts.findFirst.mockResolvedValue(null);
    mockPrisma.posts.update.mockImplementation(async ({ data }) => ({
        id: ID,
        tags: [],
        ...data,
    }));
    mockPrisma.posts.create.mockImplementation(async ({ data }) => data);
});

const payload = {
    author: "a",
    title: "Hello World",
    description: "",
    tags: [],
    blogContent: "<p>x</p>",
};

describe("CreatePost", () => {
    it("gives autosave-created drafts their id as a provisional slug", async () => {
        const post = await CreatePost(payload, { autosave: true });
        expect(post.link).toBe(post.id);
        expect(post.publishedAt).toBeNull();
        expect(post.isPublished).toBe(false);
    });

    it("names manually created posts from the title", async () => {
        const post = await CreatePost(payload);
        expect(post.link).toBe("hello-world");
    });
});

describe("UpdatePost slugs", () => {
    it("replaces a provisional slug with the title on a manual save", async () => {
        mockPrisma.posts.findUnique.mockResolvedValue(stored({ link: ID }));
        await UpdatePost(ID, { title: "Hello World" });
        expect(lastUpdate()).toMatchObject({
            link: "hello-world",
            previousLinks: [],
        });
    });

    it("keeps the slug when only the title changes", async () => {
        mockPrisma.posts.findUnique.mockResolvedValue(stored());
        await UpdatePost(ID, { title: "Another Title" });
        expect(lastUpdate().link).toBeUndefined();
        expect(lastUpdate().updatedAt).toBeInstanceOf(Date);
    });

    it("does not record slugs of a post that was never public", async () => {
        mockPrisma.posts.findUnique.mockResolvedValue(stored());
        await UpdatePost(ID, { link: "renamed" });
        expect(lastUpdate()).toMatchObject({
            link: "renamed",
            previousLinks: [],
        });
    });

    it("records the old slug of a post that has been public", async () => {
        mockPrisma.posts.findUnique.mockResolvedValue(
            stored({ publishedAt: new Date(), previousLinks: ["older"] }),
        );
        await UpdatePost(ID, { link: "renamed" });
        expect(lastUpdate()).toMatchObject({
            link: "renamed",
            previousLinks: ["older", "hello-world"],
        });
    });

    it("makes a returned-to slug current instead of a redirect", async () => {
        mockPrisma.posts.findUnique.mockResolvedValue(
            stored({ publishedAt: new Date(), previousLinks: ["older"] }),
        );
        await UpdatePost(ID, { link: "older" });
        expect(lastUpdate()).toMatchObject({
            link: "older",
            previousLinks: ["hello-world"],
        });
    });

    it("avoids slugs other posts still redirect from", async () => {
        mockPrisma.posts.findUnique.mockResolvedValue(stored());
        mockPrisma.posts.findFirst
            .mockResolvedValueOnce({ id: "other" })
            .mockResolvedValue(null);
        await UpdatePost(ID, { link: "taken" });
        expect(mockPrisma.posts.findFirst.mock.calls[0][0].where.OR).toEqual([
            { link: "taken" },
            { previousLinks: { has: "taken" } },
        ]);
        expect(lastUpdate().link).toBe("taken-2");
    });
});

describe("SetPostPublished", () => {
    it("names a provisional post and stamps the first publish", async () => {
        mockPrisma.posts.findUnique.mockResolvedValue(stored({ link: ID }));
        await SetPostPublished(ID, true);
        const data = lastUpdate();
        expect(data).toMatchObject({ isPublished: true, link: "hello-world" });
        expect(data.publishedAt).toBeInstanceOf(Date);
        expect(data.updatedAt).toBeUndefined();
    });

    it("keeps the first publish date and slug when republishing", async () => {
        mockPrisma.posts.findUnique.mockResolvedValue(
            stored({ publishedAt: new Date("2024-01-01") }),
        );
        await SetPostPublished(ID, true);
        expect(lastUpdate()).toEqual({ isPublished: true });
    });

    it("unpublishes without touching dates", async () => {
        await SetPostPublished(ID, false);
        expect(lastUpdate()).toEqual({ isPublished: false });
    });
});
