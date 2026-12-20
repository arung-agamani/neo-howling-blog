import React from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import type { TagPostSummary } from "@/hooks/api/useTags";
import { formatDate } from "@/components/admin/posts/utils";

export default function TagPostsList({ posts }: { posts: TagPostSummary[] }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Posts with this tag ({posts.length})</CardTitle>
            </CardHeader>
            <CardContent>
                {posts.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        No posts use this tag.
                    </p>
                ) : (
                    <ul className="divide-y">
                        {posts.map((post) => (
                            <li
                                key={post.id}
                                className="flex items-center justify-between gap-3 py-3"
                            >
                                <div className="min-w-0">
                                    <p className="flex items-center gap-2 font-medium">
                                        <span className="truncate">
                                            {post.title}
                                        </span>
                                        <Badge
                                            variant={
                                                post.isPublished
                                                    ? "default"
                                                    : "secondary"
                                            }
                                        >
                                            {post.isPublished
                                                ? "Published"
                                                : "Draft"}
                                        </Badge>
                                    </p>
                                    <p className="truncate text-sm text-muted-foreground">
                                        {formatDate(post.publishedAt)}
                                        {post.description
                                            ? ` · ${post.description}`
                                            : ""}
                                    </p>
                                </div>
                                <Button asChild variant="ghost" size="icon">
                                    <Link
                                        href={`/admin/main/editor?mode=post&id=${post.id}`}
                                        aria-label={`Edit ${post.title}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Link>
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}
