import React from "react";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import type { Post, PostActionHandlers } from "./types";
import PostRowActions from "./PostRowActions";
import PostDiagnostics from "./PostDiagnostics";
import PostStatusBadge from "./PostStatusBadge";
import { formatDate, getAuthorDisplayName } from "./utils";

interface PostsDataTableProps extends PostActionHandlers {
    posts: Post[];
    busyPostId?: string | null;
    selectedIds: ReadonlySet<string>;
    onSelectChange: (post: Post, selected: boolean) => void;
}

export default function PostsDataTable({
    posts,
    busyPostId,
    selectedIds,
    onSelectChange,
    ...actions
}: PostsDataTableProps) {
    return (
        <div className="overflow-x-auto rounded-lg border">
            <Table className="min-w-[64rem]">
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-10" />
                        <TableHead>Title</TableHead>
                        <TableHead className="w-28">Status</TableHead>
                        <TableHead className="w-[18%]">Tags</TableHead>
                        <TableHead className="w-28">Created</TableHead>
                        <TableHead className="w-28">Updated</TableHead>
                        <TableHead className="w-28">Published</TableHead>
                        <TableHead className="w-44 text-right">
                            Actions
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {posts.map((post) => (
                        <TableRow
                            key={post.id}
                            data-state={
                                selectedIds.has(post.id) ? "selected" : undefined
                            }
                        >
                            <TableCell className="align-top">
                                <Checkbox
                                    checked={selectedIds.has(post.id)}
                                    onCheckedChange={(checked) =>
                                        onSelectChange(post, checked === true)
                                    }
                                    aria-label={`Select ${post.title}`}
                                />
                            </TableCell>
                            <TableCell className="align-top">
                                <p className="font-medium">{post.title}</p>
                                <p className="text-xs text-muted-foreground">
                                    {getAuthorDisplayName(post.author)}
                                </p>
                            </TableCell>
                            <TableCell className="align-top">
                                <div className="flex flex-col items-start gap-1">
                                    <PostStatusBadge post={post} />
                                    <PostDiagnostics post={post} />
                                </div>
                            </TableCell>
                            <TableCell className="align-top">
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
                                            +{post.tags.length - 3}
                                        </Badge>
                                    )}
                                </div>
                            </TableCell>
                            <TableCell className="align-top text-sm text-muted-foreground">
                                {formatDate(post.createdAt)}
                            </TableCell>
                            <TableCell className="align-top text-sm text-muted-foreground">
                                {formatDate(post.updatedAt)}
                            </TableCell>
                            <TableCell className="align-top text-sm text-muted-foreground">
                                {formatDate(post.publishedAt)}
                            </TableCell>
                            <TableCell className="align-top">
                                <div className="flex justify-end">
                                    <PostRowActions
                                        post={post}
                                        busy={busyPostId === post.id}
                                        {...actions}
                                    />
                                </div>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
