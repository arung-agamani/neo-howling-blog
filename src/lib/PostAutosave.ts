import { createHash } from "node:crypto";
import prisma from "@/utils/prisma";
import { applyTagDiff, normalizeTags } from "@/services/tagSync";

export interface AutosaveFields {
    title: string;
    description: string;
    tags: string[];
    bannerUrl?: string;
    blogContent: string;
    blogContentDelta?: string | null;
}

export type AutosaveTarget = "post" | "autosave";

export interface AutosaveResult {
    /** False when the incoming content equals what is already stored. */
    changed: boolean;
    /**
     * Where the content ended up: `post` when the post row now matches it
     * (drafts, or edits identical to the live version), `autosave` when it
     * is held in the user's slot because the live post differs.
     */
    target: AutosaveTarget;
    savedAt: Date;
    /** The post's own `updatedAt` after the call, for client cache upkeep. */
    postUpdatedAt: Date | null;
}

export class AutosaveError extends Error {
    constructor(
        public code: "not_found" | "trashed",
        message: string,
    ) {
        super(message);
    }
}

/** Stable fingerprint of the user-editable content, used to skip no-op saves. */
export function hashContent(fields: AutosaveFields): string {
    return createHash("sha256")
        .update(
            JSON.stringify([
                fields.title.trim(),
                fields.description.trim(),
                normalizeTags(fields.tags),
                fields.bannerUrl?.trim() || "",
                fields.blogContent,
                fields.blogContentDelta ?? "",
            ]),
        )
        .digest("hex");
}

function toFields(row: {
    title: string;
    description: string;
    tags: string[];
    bannerUrl: string | null;
    blogContent: string;
    blogContentDelta: string | null;
}): AutosaveFields {
    return {
        title: row.title,
        description: row.description,
        tags: row.tags,
        bannerUrl: row.bannerUrl ?? undefined,
        blogContent: row.blogContent,
        blogContentDelta: row.blogContentDelta,
    };
}

/**
 * WordPress semantics:
 * - unpublished post: autosave writes straight into the post row;
 * - published post: autosave writes the caller's single slot and leaves the
 *   live post untouched.
 * Slug, publish state and trash state are never changed by an autosave.
 */
export async function AutosavePost(
    postId: string,
    userId: string,
    fields: AutosaveFields,
): Promise<AutosaveResult> {
    const post = await prisma.posts.findUnique({ where: { id: postId } });
    if (!post) throw new AutosaveError("not_found", "Post not found");
    if (post.deleted) {
        throw new AutosaveError("trashed", "Post is in the trash");
    }

    const incomingHash = hashContent(fields);
    const postHash = hashContent(toFields(post));
    const now = new Date();
    const tags = normalizeTags(fields.tags);

    if (!post.isPublished) {
        if (incomingHash === postHash) {
            return {
                changed: false,
                target: "post",
                savedAt: post.updatedAt ?? now,
                postUpdatedAt: post.updatedAt,
            };
        }

        const updated = await prisma.posts.update({
            where: { id: postId },
            data: {
                title: fields.title.trim(),
                description: fields.description.trim(),
                tags,
                bannerUrl: fields.bannerUrl?.trim() || null,
                blogContent: fields.blogContent,
                blogContentDelta: fields.blogContentDelta ?? null,
                updatedAt: now,
            },
        });
        await applyTagDiff(
            postId,
            post.deleted ? [] : normalizeTags(post.tags),
            tags,
        );
        return {
            changed: true,
            target: "post",
            savedAt: now,
            postUpdatedAt: updated.updatedAt,
        };
    }

    // Published: identical to the live version means any slot is redundant.
    if (incomingHash === postHash) {
        await prisma.postAutosaves.deleteMany({ where: { postId, userId } });
        return {
            changed: false,
            target: "post",
            savedAt: now,
            postUpdatedAt: post.updatedAt,
        };
    }

    const existing = await prisma.postAutosaves.findUnique({
        where: { postId_userId: { postId, userId } },
        select: { contentHash: true, updatedAt: true },
    });
    if (existing?.contentHash === incomingHash) {
        return {
            changed: false,
            target: "autosave",
            savedAt: existing.updatedAt,
            postUpdatedAt: post.updatedAt,
        };
    }

    const data = {
        title: fields.title.trim(),
        description: fields.description.trim(),
        tags,
        bannerUrl: fields.bannerUrl?.trim() || null,
        blogContent: fields.blogContent,
        blogContentDelta: fields.blogContentDelta ?? null,
        contentHash: incomingHash,
        updatedAt: now,
    };
    await prisma.postAutosaves.upsert({
        where: { postId_userId: { postId, userId } },
        create: { postId, userId, ...data },
        update: data,
    });
    return {
        changed: true,
        target: "autosave",
        savedAt: now,
        postUpdatedAt: post.updatedAt,
    };
}

/**
 * The caller's autosave for a post, or null when there is none or it is not
 * newer than the post (a later manual save supersedes it).
 */
export async function GetNewerAutosave(postId: string, userId: string) {
    const [slot, post] = await Promise.all([
        prisma.postAutosaves.findUnique({
            where: { postId_userId: { postId, userId } },
        }),
        prisma.posts.findUnique({
            where: { id: postId },
            select: { updatedAt: true },
        }),
    ]);
    if (!slot || !post) return null;
    if (post.updatedAt && post.updatedAt >= slot.updatedAt) return null;
    return slot;
}

export async function DeleteAutosaves(postId: string, userId?: string) {
    await prisma.postAutosaves.deleteMany({
        where: userId ? { postId, userId } : { postId },
    });
}
