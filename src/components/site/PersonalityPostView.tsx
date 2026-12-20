import Link from "next/link";
import { Heading, Lead, Muted } from "@/components/Typography";
import PostContentRenderer from "@/components/PostContentRenderer";
import RecommendedPosts from "@/components/UserPageV2/RecommendedPost";
import PageReadySignal from "@/components/UserPageV2/PageReadySignal";
import { PostViewTracker } from "@/hooks/usePageView";
import LocalDate from "./LocalDate";
import type { SitePost } from "./types";

/** The route param arrives percent-encoded; show it readable, keep it raw if malformed. */
function readableIdentifier(identifier: string): string {
    try {
        return decodeURIComponent(identifier);
    } catch {
        return identifier;
    }
}

export default function PersonalityPostView({
    post,
    identifier,
}: {
    post: SitePost;
    identifier: string;
}) {
    return (
        <PageReadySignal>
            <PostViewTracker postId={post.id} />
            <div className="p-6 bg-white/85 contrast:bg-white dark:bg-slate-800/55 dark:contrast:bg-slate-800 shadow">
                <nav aria-label="breadcrumb">
                    <ol className="flex space-x-2 text-sm">
                        <li>
                            <Link
                                href="/"
                                className="text-blue-600 dark:text-blue-400 hover:underline"
                            >
                                Home
                            </Link>
                        </li>
                        <li>
                            <span className="text-gray-400 dark:text-gray-500">
                                /
                            </span>
                        </li>
                        <li
                            aria-current="page"
                            className="text-gray-700 dark:text-gray-200 font-semibold"
                        >
                            {readableIdentifier(identifier)}
                        </li>
                    </ol>
                </nav>
                <Heading className="mt-4 mb-2">{post.title}</Heading>
                <Lead>{post.description}</Lead>
                {post.publishedAt && (
                    <Muted>
                        Published at:{" "}
                        <LocalDate date={post.publishedAt} withTime />
                    </Muted>
                )}
                <div className="dark:border-b-slate-700 border-b-slate-300 border-b" />
                <PostContentRenderer html={post.blogContent ?? ""} />
                <hr />
                <RecommendedPosts postId={identifier} />
            </div>
        </PageReadySignal>
    );
}
