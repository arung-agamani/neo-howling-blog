import prisma from "@/utils/prisma";
import { withoutDiary } from "@/lib/diary";
import { PostCard } from "./SimplePostCard";

/** Up to three more posts: shared tags first, otherwise the latest. */
export default async function SimpleRelatedPosts({
    postId,
    tags,
}: {
    postId: string;
    tags: string[];
}) {
    const posts = await prisma.posts.findMany({
        where: {
            AND: [
                {
                    isPublished: true,
                    deleted: { not: true },
                    id: { not: postId },
                },
                withoutDiary,
                ...(tags.length > 0 ? [{ tags: { hasSome: tags } }] : []),
            ],
        },
        select: {
            id: true,
            title: true,
            description: true,
            datePosted: true,
            link: true,
            tags: true,
            bannerUrl: true,
        },
        orderBy: [{ datePosted: "desc" }, { id: "desc" }],
        take: 3,
    });

    if (posts.length === 0) return null;

    return (
        <section aria-label="Keep reading" className="mt-16 border-t pt-10">
            <h2 className="mb-6 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Keep reading
            </h2>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {posts.map((post) => (
                    <PostCard key={post.id} post={post} />
                ))}
            </div>
        </section>
    );
}
