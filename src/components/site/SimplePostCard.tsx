/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { publicPostPath } from "@/lib/diary";
import LocalDate from "./LocalDate";
import TagChips from "./TagChips";

export interface SimplePostCardData {
    id: string;
    title: string;
    description: string;
    publishedAt: Date | null;
    link: string | null;
    tags: string[];
    bannerUrl: string | null;
}

function Banner({ post, eager }: { post: SimplePostCardData; eager: boolean }) {
    return (
        <div className="aspect-[16/9] w-full overflow-hidden rounded-lg bg-gradient-to-br from-muted to-muted/40">
            {post.bannerUrl && (
                <img
                    src={post.bannerUrl}
                    alt=""
                    loading={eager ? "eager" : "lazy"}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
            )}
        </div>
    );
}

/** The large first card on page one. */
export function FeaturedPostCard({ post }: { post: SimplePostCardData }) {
    return (
        <article className="group grid gap-6 md:grid-cols-2 md:items-center">
            <Link href={publicPostPath(post)} tabIndex={-1} aria-hidden>
                <Banner post={post} eager />
            </Link>
            <div className="space-y-3">
                <TagChips tags={post.tags} limit={3} />
                <h2 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
                    <Link href={publicPostPath(post)} className="hover:underline">
                        {post.title}
                    </Link>
                </h2>
                <p className="text-muted-foreground">{post.description}</p>
                <p className="simple-mono text-xs text-muted-foreground">
                    {post.publishedAt && <LocalDate date={post.publishedAt} />}
                </p>
            </div>
        </article>
    );
}

export function PostCard({ post }: { post: SimplePostCardData }) {
    return (
        <article className="group flex flex-col gap-3">
            <Link href={publicPostPath(post)} tabIndex={-1} aria-hidden>
                <Banner post={post} eager={false} />
            </Link>
            <TagChips tags={post.tags} limit={2} />
            <h3 className="text-lg font-semibold leading-snug">
                <Link href={publicPostPath(post)} className="hover:underline">
                    {post.title}
                </Link>
            </h3>
            <p className="line-clamp-3 text-sm text-muted-foreground">
                {post.description}
            </p>
            <p className="simple-mono mt-auto text-xs text-muted-foreground">
                {post.publishedAt && <LocalDate date={post.publishedAt} />}
            </p>
        </article>
    );
}
