import { eligiblePosts, formatBulkResult } from "./bulkActions";
import type { Post } from "./types";

const make = (id: string, extra: Partial<Post>): Post => ({
    id,
    title: id,
    link: id,
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
    publishedAt: null,
    deletedAt: null,
    tags: [],
    isPublished: false,
    ...extra,
});

const posts = [
    make("draft", {}),
    make("live", { isPublished: true }),
    make("gone", { deletedAt: "2026-02-01" }),
];

const ids = (list: Post[]) => list.map((post) => post.id);

describe("eligiblePosts", () => {
    it("publishes only drafts and unpublishes only live posts", () => {
        expect(ids(eligiblePosts("publish", posts))).toEqual(["draft"]);
        expect(ids(eligiblePosts("unpublish", posts))).toEqual(["live"]);
    });

    it("never publishes a trashed post", () => {
        const trashedDraft = make("t", { deletedAt: "2026-02-01", isPublished: false });
        expect(eligiblePosts("publish", [trashedDraft])).toEqual([]);
    });

    it("trashes live posts and restores or purges trashed ones", () => {
        expect(ids(eligiblePosts("trash", posts))).toEqual(["draft", "live"]);
        expect(ids(eligiblePosts("restore", posts))).toEqual(["gone"]);
        expect(ids(eligiblePosts("purge", posts))).toEqual(["gone"]);
    });
});

describe("formatBulkResult", () => {
    it("pluralises and reports failures", () => {
        expect(formatBulkResult("publish", 1, 0)).toBe("Published 1 post.");
        expect(formatBulkResult("trash", 3, 2)).toBe(
            "Moved to trash 3 posts; 2 failed.",
        );
    });
});
