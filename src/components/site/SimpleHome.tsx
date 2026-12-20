import prisma from "@/utils/prisma";
import { withoutDiary } from "@/lib/diary";
import { publicPost } from "@/lib/postVisibility";
import { FeaturedPostCard, PostCard } from "./SimplePostCard";
import { SimpleDiaryStrip } from "./SimpleDiary";
import SimplePager from "./SimplePager";
import { SITE_NAME, SITE_TAGLINE } from "./siteInfo";

const PAGE_SIZE = 10;

/** Server-rendered post list; diary entries get their own strip and page. */
export default async function SimpleHome({ page }: { page: number }) {
    const where = {
        AND: [publicPost, withoutDiary],
    };

    const [posts, totalCount] = await Promise.all([
        prisma.posts.findMany({
            where,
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
            skip: (page - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
        }),
        prisma.posts.count({ where }),
    ]);
    const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    const featured = page === 1 ? posts[0] : undefined;
    const rest = page === 1 ? posts.slice(1) : posts;

    return (
        <div className="space-y-12 pb-12">
            {page === 1 && (
                <section className="space-y-2 border-b pb-8">
                    <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                        {SITE_NAME}
                    </h1>
                    <p className="max-w-2xl text-lg text-muted-foreground">
                        {SITE_TAGLINE}
                    </p>
                </section>
            )}

            {posts.length === 0 && (
                <p className="text-muted-foreground">No posts here yet.</p>
            )}

            {featured && <FeaturedPostCard post={featured} />}

            {page === 1 && <SimpleDiaryStrip />}

            {rest.length > 0 && (
                <section aria-label="Posts">
                    {page === 1 && (
                        <h2 className="mb-6 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                            Latest posts
                        </h2>
                    )}
                    <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                        {rest.map((post) => (
                            <PostCard key={post.id} post={post} />
                        ))}
                    </div>
                </section>
            )}

            <SimplePager page={page} totalPages={totalPages} basePath="/" />
        </div>
    );
}
