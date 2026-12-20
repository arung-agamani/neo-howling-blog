import { cache } from "react";
import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import type { Prisma, posts } from "@prisma/client";
import prisma from "@/utils/prisma";
import { slugFromTitle } from "@/utils/slug";
import { publicPost } from "@/lib/postVisibility";
import { publicPostPath } from "@/lib/diary";

const SITE_URL = "https://blog.howlingmoon.dev";
const FALLBACK_IMAGE = "https://cdn.howlingmoon.dev/123623765.jpg";

/**
 * A published post by id, link, or title slug, limited to `scope` (regular
 * posts or diary entries), or null. A slug the post used to have redirects
 * permanently to its current URL.
 */
async function lookupPublicPost(
    identifier: string,
    scope: Prisma.postsWhereInput,
): Promise<posts | null> {
    // Route params arrive decoded; a literal "%" in a legacy slug would make
    // decodeURIComponent throw, so fall back to the raw value.
    let decodedIdentifier = identifier;
    try {
        decodedIdentifier = decodeURIComponent(identifier);
    } catch {
        // Keep the raw identifier.
    }

    const visible: Prisma.postsWhereInput = { AND: [publicPost, scope] };

    // 1. By id, when the identifier looks like a MongoDB ObjectId.
    if (/^[a-fA-F0-9]{24}$/.test(decodedIdentifier)) {
        const postById = await prisma.posts.findFirst({
            where: { id: decodedIdentifier, ...visible },
        });
        if (postById) return postById;
    }

    // 2. By link.
    const postByLink = await prisma.posts.findFirst({
        where: { link: decodedIdentifier, ...visible },
    });
    if (postByLink) return postByLink;

    // 3. By a slug the post had before; its current URL replaces it.
    const movedPost = await prisma.posts.findFirst({
        where: { AND: [visible, { previousLinks: { has: decodedIdentifier } }] },
        select: { id: true, link: true, tags: true },
    });
    if (movedPost) permanentRedirect(publicPostPath(movedPost));

    // 4. By a slug inferred from the title (legacy URLs).
    const candidates = await prisma.posts.findMany({
        where: visible,
        select: { id: true, title: true },
    });
    const match = candidates.find(
        (post) => slugFromTitle(post.title) === decodedIdentifier,
    );
    return match ? prisma.posts.findUnique({ where: { id: match.id } }) : null;
}

/** Metadata and page both need the post; share one lookup per request. */
export const findPublicPost = cache(lookupPublicPost);

export function publicPostMetadata(
    post: posts | null,
    path: string,
): Metadata {
    const title = post?.title || "Post not found";
    const description =
        post?.description || "The requested post could not be found.";

    return {
        title,
        description,
        metadataBase: new URL(SITE_URL),
        openGraph: {
            title,
            description,
            url: `${SITE_URL}${path}`,
            images: [{ url: post?.bannerUrl || FALLBACK_IMAGE }],
            type: "article",
        },
    };
}
