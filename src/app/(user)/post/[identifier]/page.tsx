import React, { cache } from "react";
import { notFound } from "next/navigation";
import prisma from "@/utils/prisma";
import { slugFromTitle } from "@/utils/slug";
import { Metadata } from "next";
import PersonalityPostView from "@/components/site/PersonalityPostView";
import SimplePostView from "@/components/site/SimplePostView";
import { getSiteMode } from "@/lib/siteMode.server";

async function lookupPost(identifier: string) {
    // Route params arrive decoded; a literal "%" in a legacy slug would make
    // decodeURIComponent throw, so fall back to the raw value.
    let decodedIdentifier = identifier;
    try {
        decodedIdentifier = decodeURIComponent(identifier);
    } catch {
        // Keep the raw identifier.
    }

    const visiblePost = {
        isPublished: true,
        deleted: { not: true },
    } as const;

    // Check if identifier looks like a MongoDB ObjectId (24 hex characters)
    const isObjectId = /^[a-fA-F0-9]{24}$/.test(decodedIdentifier);

    // 1. Try to find by ID first (only if it looks like an ObjectId)
    if (isObjectId) {
        const postById = await prisma.posts.findFirst({
            where: { id: decodedIdentifier, ...visiblePost },
        });
        if (postById) return postById;
    }

    // 2. Try to find by link field
    const postByLink = await prisma.posts.findFirst({
        where: { link: decodedIdentifier, ...visiblePost },
    });
    if (postByLink) return postByLink;

    // 3. Try to find by title slug (infer from title)
    const allPosts = await prisma.posts.findMany({
        where: {
            isPublished: true,
            deleted: { not: true },
        },
        select: {
            id: true,
            title: true,
            author: true,
            bannerUrl: true,
            blogContent: true,
            blogContentDelta: true,
            datePosted: true,
            description: true,
            imageheader: true,
            isBannerDark: true,
            isFeatured: true,
            isPublished: true,
            link: true,
            tags: true,
            updatedAt: true,
            deleted: true,
            deletedAt: true,
            v: true,
        },
    });

    const postBySlug = allPosts.find(
        (post) => slugFromTitle(post.title) === decodedIdentifier,
    );

    return postBySlug || null;
}

// Metadata and page both need the post; share one lookup per request.
const findPostByIdentifier = cache(lookupPost);

export async function generateMetadata(props: {
    params: Promise<{ identifier: string }>;
}): Promise<Metadata> {
    const params = await props.params;
    const { identifier } = params;
    const postData = await findPostByIdentifier(identifier);

    const metadata: Metadata = {
        title: postData?.title || "Post not found",
        description:
            postData?.description || "The requested post could not be found.",
        metadataBase: new URL("https://blog.howlingmoon.dev"),
        openGraph: {
            title: postData?.title || "Post not found",
            description:
                postData?.description ||
                "The requested post could not be found.",
            url: `https://blog.howlingmoon.dev/post/${identifier}`,
            images: [
                {
                    url:
                        postData?.bannerUrl ||
                        "https://cdn.howlingmoon.dev/123623765.jpg",
                },
            ],
            type: "article",
        },
    };

    return metadata;
}

export default async function PostDetailPage({
    params,
}: {
    params: Promise<{ identifier: string }>;
}) {
    const { identifier } = await params;
    const [postData, mode] = await Promise.all([
        findPostByIdentifier(identifier),
        getSiteMode(),
    ]);
    if (!postData) notFound();

    return mode === "simple" ? (
        <SimplePostView post={postData} />
    ) : (
        <PersonalityPostView post={postData} identifier={identifier} />
    );
}
