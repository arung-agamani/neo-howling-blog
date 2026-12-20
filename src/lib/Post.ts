import prisma from "@/utils/prisma";
import { Prisma } from "@prisma/client";
import { ObjectId } from "mongodb";
import { applyTagDiff, normalizeTags } from "@/services/tagSync";
import { ensureUniqueLink } from "@/services/postSlug";

export class DeleteError extends Error {
    public msg: string = "Error when deleting post";
    public err: Error = new Error();
    constructor(error: Error, msg: string = "Error when deleting post") {
        super(msg);
        this.msg = msg;
        this.message = msg;
        this.err = error;
    }
}

export async function GetPost(id: string) {
    const post = await prisma.posts.findFirst({
        where: {
            id,
        },
    });
    return post;
}

/*
 * Slug lifecycle:
 * - A post created by autosave uses its id as the slug (provisional).
 * - A manual save with a title replaces a provisional slug with one derived
 *   from the title; publishing does the same if it is still provisional.
 * - Afterwards the slug only changes on an explicit edit. Once the post has
 *   been public (`publishedAt` set), the replaced slug is kept in
 *   `previousLinks` so old URLs redirect.
 */

export interface CreatePostPayload {
    author: string;
    title: string;
    description: string;
    tags: string[];
    bannerUrl?: string;
    blogContent: string;
    /** JSON block document written by the v2 editor. */
    blogContentDelta?: string;
}

export async function CreatePost(
    data: CreatePostPayload,
    { autosave = false }: { autosave?: boolean } = {},
) {
    const id = new ObjectId().toHexString();
    const link =
        autosave || !data.title.trim()
            ? id
            : await ensureUniqueLink(data.title);
    const tags = normalizeTags(data.tags);
    const now = new Date();

    const createRes = await prisma.posts.create({
        data: {
            ...data,
            id,
            tags,
            link,
            previousLinks: [],
            createdAt: now,
            updatedAt: now,
            publishedAt: null,
            isPublished: false,
            deletedAt: null,
        },
    });

    // New tags must exist in the tag collection or they never appear in
    // suggestions and their counts stay at zero.
    await applyTagDiff(createRes.id, [], tags);

    return createRes;
}

/** A content or metadata edit: a manual save in an editor. */
export interface UpdatePostSchema {
    title?: string;
    /** Explicit slug change; omitted means the current slug is kept. */
    link?: string;
    author?: string;
    bannerUrl?: string;
    blogContent?: string;
    /** JSON block document written by the v2 editor. */
    blogContentDelta?: string | null;
    description?: string;
    tags?: string[];
}

interface SlugState {
    id: string;
    link: string;
    previousLinks: string[];
    publishedAt: Date | null;
}

/** The fields that move `post` to `nextLink`, recording the old slug. */
function slugChange(
    post: SlugState,
    nextLink: string,
): Pick<Prisma.postsUpdateInput, "link" | "previousLinks"> {
    // Returning to an old slug makes it current again, not a redirect.
    const kept = post.previousLinks.filter((link) => link !== nextLink);
    // Only a slug that may have been shared needs to keep working; the id
    // always resolves on its own.
    const record = post.publishedAt !== null && post.link !== post.id;
    return {
        link: nextLink,
        previousLinks: record && !kept.includes(post.link)
            ? [...kept, post.link]
            : kept,
    };
}

const slugStateSelect = {
    id: true,
    link: true,
    previousLinks: true,
    publishedAt: true,
} as const;

export async function UpdatePost(id: string, data: UpdatePostSchema) {
    const before = await prisma.posts.findUnique({
        where: { id },
        select: { ...slugStateSelect, title: true, tags: true, deletedAt: true },
    });
    if (!before) return null;

    const { link: requestedLink, ...fields } = data;
    const updateData: Prisma.postsUpdateInput = {
        ...fields,
        updatedAt: new Date(),
    };

    const explicitLink = requestedLink?.trim();
    const title = (data.title ?? before.title).trim();
    let nextLink: string | undefined;
    if (explicitLink) {
        nextLink = await ensureUniqueLink(explicitLink, id);
    } else if (before.link === before.id && title) {
        nextLink = await ensureUniqueLink(title, id);
    }
    if (nextLink && nextLink !== before.link) {
        Object.assign(updateData, slugChange(before, nextLink));
    }

    if (data.tags !== undefined) {
        updateData.tags = normalizeTags(data.tags);
    }

    // A client that saved HTML without block JSON did not come from the v2
    // editor (e.g. the v1 Quill editor). Drop the stale block document so the
    // next load reads the HTML instead of an outdated snapshot.
    if (data.blogContent !== undefined && data.blogContentDelta === undefined) {
        updateData.blogContentDelta = null;
    }

    const res = await prisma.posts.update({
        where: { id },
        data: updateData,
    });

    // Trashed posts do not count toward tag membership.
    if (!before.deletedAt) {
        await applyTagDiff(
            id,
            normalizeTags(before.tags),
            normalizeTags(res.tags),
        );
    }

    // A content save supersedes every autosave slot for this post.
    if (data.blogContent !== undefined) {
        await prisma.postAutosaves.deleteMany({ where: { postId: id } });
    }

    return res;
}

/**
 * Publishing freezes the slug: a still-provisional one is derived from the
 * title first, and the first publish records `publishedAt`, the post date.
 * Visibility changes do not count as edits, so `updatedAt` is left alone.
 */
export async function SetPostPublished(id: string, publish: boolean) {
    if (!publish) {
        return prisma.posts.update({
            where: { id },
            data: { isPublished: false },
        });
    }

    const before = await prisma.posts.findUnique({
        where: { id },
        select: { ...slugStateSelect, title: true },
    });
    if (!before) return null;

    const data: Prisma.postsUpdateInput = { isPublished: true };
    if (before.publishedAt === null) data.publishedAt = new Date();
    if (before.link === before.id && before.title.trim()) {
        Object.assign(
            data,
            slugChange(before, await ensureUniqueLink(before.title, id)),
        );
    }
    return prisma.posts.update({ where: { id }, data });
}

export async function SetPostFeatured(id: string, isFeatured: boolean) {
    return prisma.posts.update({ where: { id }, data: { isFeatured } });
}

/** Moves a post to the trash; its tags stop counting it. */
export async function DeletePost(id: string) {
    try {
        const before = await prisma.posts.findUnique({
            where: { id },
            select: { tags: true, deletedAt: true },
        });

        const res = await prisma.posts.update({
            where: { id },
            data: { deletedAt: before?.deletedAt ?? new Date() },
        });

        if (before && !before.deletedAt) {
            await applyTagDiff(id, normalizeTags(before.tags), []);
        }

        return res;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            throw new DeleteError(error, error.code);
        } else {
            throw new DeleteError(error as Error);
        }
    }
}

/** Takes a post out of the trash; its tags count it again. */
export async function RestorePost(id: string) {
    const before = await prisma.posts.findUnique({
        where: { id },
        select: { tags: true, deletedAt: true },
    });
    if (!before) return null;

    const res = await prisma.posts.update({
        where: { id },
        data: { deletedAt: null },
    });
    if (before.deletedAt) {
        await applyTagDiff(id, [], normalizeTags(before.tags));
    }
    return res;
}

export async function HardDeletePost(id: string) {
    try {
        const before = await prisma.posts.findUnique({
            where: { id },
            select: { tags: true, deletedAt: true },
        });

        const res = await prisma.posts.delete({
            where: { id },
        });
        await prisma.postAutosaves.deleteMany({ where: { postId: id } });

        if (before && !before.deletedAt) {
            await applyTagDiff(id, normalizeTags(before.tags), []);
        }

        return res;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            throw new DeleteError(error, error.code);
        } else {
            throw new DeleteError(error as Error);
        }
    }
}

export async function ErrorBoundary(fn: any) {
    try {
        return await fn();
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            throw new DeleteError(error, error.code);
        } else {
            throw new DeleteError(error as Error);
        }
    }
}
