import Link from "next/link";
import prisma from "@/utils/prisma";
import { withoutDiary } from "@/lib/diary";
import { FeaturedPostCard, PostCard } from "./SimplePostCard";
import { SITE_NAME, SITE_TAGLINE } from "./siteInfo";

const PAGE_SIZE = 10;

export function parsePageParam(value: string | undefined): number {
    const page = Number.parseInt(value ?? "", 10);
    return Number.isFinite(page) && page > 0 ? page : 1;
}

const pagerLink =
    "rounded-md border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted";

/** Server-rendered post list; diary entries stay out of the simple view. */
export default async function SimpleHome({ page }: { page: number }) {
    const where = {
        AND: [{ isPublished: true, deleted: { not: true } }, withoutDiary],
    };

    const [posts, totalCount] = await Promise.all([
        prisma.posts.findMany({
            where,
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

            {totalPages > 1 && (
                <nav
                    aria-label="Pagination"
                    className="flex items-center justify-between"
                >
                    {page > 1 ? (
                        <Link
                            href={page === 2 ? "/" : `/?page=${page - 1}`}
                            className={pagerLink}
                        >
                            ← Newer
                        </Link>
                    ) : (
                        <span />
                    )}
                    <span className="text-sm text-muted-foreground">
                        Page {page} of {totalPages}
                    </span>
                    {page < totalPages ? (
                        <Link href={`/?page=${page + 1}`} className={pagerLink}>
                            Older →
                        </Link>
                    ) : (
                        <span />
                    )}
                </nav>
            )}
        </div>
    );
}
