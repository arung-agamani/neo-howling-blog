import React from "react";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import PersonalityPostView from "@/components/site/PersonalityPostView";
import SimplePostView from "@/components/site/SimplePostView";
import { getSiteMode } from "@/lib/siteMode.server";
import { onlyDiary } from "@/lib/diary";
import { findPublicPost, publicPostMetadata } from "@/lib/publicPostLookup";

// Only diary entries resolve here; regular posts live under /post.

export async function generateMetadata(props: {
    params: Promise<{ identifier: string }>;
}): Promise<Metadata> {
    const { identifier } = await props.params;
    const post = await findPublicPost(identifier, onlyDiary);
    return publicPostMetadata(post, `/diary/${identifier}`);
}

export default async function DiaryEntryPage({
    params,
}: {
    params: Promise<{ identifier: string }>;
}) {
    const { identifier } = await params;
    const [post, mode] = await Promise.all([
        findPublicPost(identifier, onlyDiary),
        getSiteMode(),
    ]);
    if (!post) notFound();

    return mode === "simple" ? (
        <SimplePostView post={post} diary />
    ) : (
        <PersonalityPostView post={post} identifier={identifier} />
    );
}
