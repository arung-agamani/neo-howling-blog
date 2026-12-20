import prisma from "@/utils/prisma";
import { onlyDiary, withoutDiary } from "@/lib/diary";
import { publicPost } from "@/lib/postVisibility";
import { PostCard } from "./SimplePostCard";

/**
 * Up to three more posts: shared tags first, otherwise the latest. Diary
 * entries all share the diary tags, so an entry shows the latest entries.
 */
export default async function SimpleRelatedPosts({
    postId,
    tags,
    diary = false,
}: {
    postId: string;
    tags: string[];
    diary?: boolean;
}) {
    const posts = await prisma.posts.findMany({
        where: {
            AND: [
                publicPost,
                { id: { not: postId } },
                diary ? onlyDiary : withoutDiary,
                ...(!diary && tags.length > 0
                    ? [{ tags: { hasSome: tags } }]
                    : []),
            ],
        },
        select: {
            id: true,
            title: true,
            description: true,
            publishedAt: true,
            link: true,
            tags: true,
            bannerUrl: true,
        },
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
        take: 3,
    });

    if (posts.length === 0) return null;

    const heading = diary ? "More from the diary" : "Keep reading";
    return (
        <section aria-label={heading} className="mt-16 border-t pt-10">
            <h2 className="mb-6 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {heading}
            </h2>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {posts.map((post) => (
                    <PostCard key={post.id} post={post} />
                ))}
            </div>
        </section>
    );
}
