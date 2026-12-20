/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import PostContentRenderer from "@/components/PostContentRenderer";
import { PostViewTracker } from "@/hooks/usePageView";
import LocalDate from "./LocalDate";
import { readingMinutes } from "./readingTime";
import PostToc from "./PostToc";
import SimpleRelatedPosts from "./SimpleRelatedPosts";
import TagChips from "./TagChips";
import type { SitePost } from "./types";

const BODY_ID = "post-body";

export default function SimplePostView({
    post,
    diary = false,
}: {
    post: SitePost;
    /** Diary entry: back to the diary, and more entries as related. */
    diary?: boolean;
}) {
    const minutes = readingMinutes(post.blogContent ?? "");

    return (
        <article className="pb-12">
            <PostViewTracker postId={post.id} />
            <div className="relative mx-auto max-w-[44rem]">
                <Link
                    href={diary ? "/diary" : "/"}
                    className="text-sm text-muted-foreground hover:text-foreground"
                >
                    {diary ? "← Diary" : "← All posts"}
                </Link>
                <header className="mt-6 space-y-4">
                    <TagChips tags={post.tags} limit={3} />
                    <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                        {post.title}
                    </h1>
                    {post.description && (
                        <p className="text-lg text-muted-foreground sm:text-xl">
                            {post.description}
                        </p>
                    )}
                    <p className="simple-mono flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
                        {post.author && (
                            <span className="font-medium text-foreground">
                                {post.author}
                            </span>
                        )}
                        {post.publishedAt && <LocalDate date={post.publishedAt} withTime />}
                        <span>{minutes} min read</span>
                    </p>
                </header>

                {post.bannerUrl && (
                    <img
                        src={post.bannerUrl}
                        alt=""
                        className="mt-8 aspect-[16/9] w-full rounded-xl object-cover"
                    />
                )}

                <PostToc targetId={BODY_ID} />

                <div id={BODY_ID} className="simple-prose mt-10">
                    <PostContentRenderer html={post.blogContent ?? ""} />
                </div>

                {post.tags.length > 0 && (
                    <div className="mt-12 flex flex-wrap items-center gap-3 border-t pt-6 text-sm text-muted-foreground">
                        Filed under
                        <TagChips tags={post.tags} />
                    </div>
                )}
            </div>

            <SimpleRelatedPosts postId={post.id} tags={post.tags} diary={diary} />
        </article>
    );
}
