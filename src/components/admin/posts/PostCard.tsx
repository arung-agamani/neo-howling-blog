import React from "react";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar, Tag, User } from "lucide-react";
import { PostCardProps } from "./types";
import PostRowActions from "./PostRowActions";
import PostDiagnostics from "./PostDiagnostics";
import PostStatusBadge from "./PostStatusBadge";
import {
    formatDate,
    getAuthorDisplayName,
    getDescriptionDisplayText,
} from "./utils";

export default function PostCard({
    post,
    busy = false,
    selected,
    onSelectChange,
    ...actions
}: PostCardProps) {
    return (
        <div
            className={`rounded-lg border p-4 transition-colors hover:bg-muted/40 ${
                selected ? "border-primary/60 bg-muted/40" : ""
            }`}
        >
            <div className="flex items-start justify-between gap-4">
                <Checkbox
                    className="mt-1.5"
                    checked={selected}
                    onCheckedChange={(checked) =>
                        onSelectChange(post, checked === true)
                    }
                    aria-label={`Select ${post.title}`}
                />
                <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold">
                            {post.title}
                        </h3>
                        <PostStatusBadge post={post} />
                        <PostDiagnostics post={post} />
                    </div>

                    <p className="line-clamp-2 text-muted-foreground">
                        {getDescriptionDisplayText(post.description)}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {getAuthorDisplayName(post.author)}
                        </div>
                        <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {post.publishedAt
                                ? `Published ${formatDate(post.publishedAt)}`
                                : `Created ${formatDate(post.createdAt)}`}
                        </div>
                        {post.tags && post.tags.length > 0 && (
                            <div className="flex items-center gap-1">
                                <Tag className="h-3 w-3" />
                                <div className="flex flex-wrap gap-1">
                                    {post.tags.slice(0, 3).map((tag) => (
                                        <Badge
                                            key={tag}
                                            variant="outline"
                                            className="text-xs"
                                        >
                                            {tag}
                                        </Badge>
                                    ))}
                                    {post.tags.length > 3 && (
                                        <Badge
                                            variant="outline"
                                            className="text-xs"
                                        >
                                            +{post.tags.length - 3} more
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <PostRowActions post={post} busy={busy} {...actions} />
            </div>
        </div>
    );
}
