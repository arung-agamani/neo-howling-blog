import type { BulkPostAction, Post } from "./types";

/** Posts the action would actually change; the rest are left alone. */
export function eligiblePosts(action: BulkPostAction, posts: Post[]): Post[] {
    switch (action) {
        case "publish":
            return posts.filter((post) => !post.deletedAt && !post.isPublished);
        case "unpublish":
            return posts.filter((post) => !post.deletedAt && post.isPublished);
        case "trash":
            return posts.filter((post) => !post.deletedAt);
        case "restore":
        case "purge":
            return posts.filter((post) => post.deletedAt);
    }
}

export const BULK_PAST_TENSE: Record<BulkPostAction, string> = {
    publish: "Published",
    unpublish: "Unpublished",
    trash: "Moved to trash",
    restore: "Restored",
    purge: "Deleted permanently",
};

export function formatBulkResult(
    action: BulkPostAction,
    done: number,
    failed: number,
): string {
    const posts = (count: number) => `${count} post${count === 1 ? "" : "s"}`;
    if (failed === 0) return `${BULK_PAST_TENSE[action]} ${posts(done)}.`;
    return `${BULK_PAST_TENSE[action]} ${posts(done)}; ${failed} failed.`;
}
