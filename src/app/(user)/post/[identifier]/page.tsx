import React from "react";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import PersonalityPostView from "@/components/site/PersonalityPostView";
import SimplePostView from "@/components/site/SimplePostView";
import { getSiteMode } from "@/lib/siteMode.server";
import { withoutDiary } from "@/lib/diary";
import { findPublicPost, publicPostMetadata } from "@/lib/publicPostLookup";

// Diary entries live under /diary; this route 404s for them.

export async function generateMetadata(props: {
    params: Promise<{ identifier: string }>;
}): Promise<Metadata> {
    const { identifier } = await props.params;
    const post = await findPublicPost(identifier, withoutDiary);
    return publicPostMetadata(post, `/post/${identifier}`);
}

export default async function PostDetailPage({
    params,
}: {
    params: Promise<{ identifier: string }>;
}) {
    const { identifier } = await params;
    const [post, mode] = await Promise.all([
        findPublicPost(identifier, withoutDiary),
        getSiteMode(),
    ]);
    if (!post) notFound();

    return mode === "simple" ? (
        <SimplePostView post={post} />
    ) : (
        <PersonalityPostView post={post} identifier={identifier} />
    );
}
