import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import prisma from "@/utils/prisma";
import PersonalityPostView from "@/components/site/PersonalityPostView";
import SimplePostView from "@/components/site/SimplePostView";
import { getSiteMode } from "@/lib/siteMode.server";
import { hasPageAccess } from "@/lib/v2auth";
import { isDiaryEntry, publicPostPath } from "@/lib/diary";

export const metadata: Metadata = {
    title: "Preview",
    robots: { index: false, follow: false },
};

/**
 * A draft or trashed post rendered with the public layout, for editors only.
 * Anyone else gets a 404, so the route never confirms a draft exists.
 */
export default async function PostPreviewPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    if (!/^[a-fA-F0-9]{24}$/.test(id)) notFound();

    const allowed = await hasPageAccess({
        roles: ["admin", "editor"],
        permission: "posts:read",
    });
    if (!allowed) notFound();

    const [post, mode] = await Promise.all([
        prisma.posts.findUnique({ where: { id } }),
        getSiteMode(),
    ]);
    if (!post) notFound();

    const trashed = post.deletedAt !== null;
    if (post.isPublished && !trashed) redirect(publicPostPath(post));

    return (
        <>
            <div
                role="status"
                className="mx-auto my-4 flex max-w-3xl flex-wrap items-center justify-between gap-2 rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
            >
                <span>
                    {trashed ? "Trashed post" : "Draft"} preview: not visible
                    to the public.
                </span>
                <Link
                    href={`/admin/main/editor?mode=post&id=${post.id}`}
                    className="font-medium underline underline-offset-2"
                >
                    Edit
                </Link>
            </div>
            {mode === "simple" ? (
                <SimplePostView post={post} diary={isDiaryEntry(post.tags)} />
            ) : (
                <PersonalityPostView post={post} identifier={post.link} />
            )}
        </>
    );
}
