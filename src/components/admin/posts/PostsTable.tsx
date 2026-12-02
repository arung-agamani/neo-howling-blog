import React from "react";
import Link from "next/link";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Eye, Loader2, Plus } from "lucide-react";
import { PostsTableProps } from "./types";
import PostCard from "./PostCard";
import PostsBulkBar from "./PostsBulkBar";
import PostsDataTable from "./PostsDataTable";
import PostsViewControls from "./PostsViewControls";

const EMPTY_COPY: Record<
    PostsTableProps["filterStatus"],
    { title: string; body: string }
> = {
    all: {
        title: "No posts yet",
        body: "Get started by creating your first post.",
    },
    published: {
        title: "No published posts",
        body: "Publish a draft to see it here.",
    },
    draft: {
        title: "No drafts",
        body: "Posts you save without publishing appear here.",
    },
    trash: {
        title: "Trash is empty",
        body: "Posts you move to trash stay here until permanently deleted.",
    },
};

export default function PostsTable({
    posts,
    filterStatus,
    searchTerm,
    isFetching = false,
    busyPostId,
    viewMode,
    onViewModeChange,
    sort,
    onSortChange,
    selectedIds,
    onSelectChange,
    onSelectAllChange,
    bulkBusy,
    onBulkAction,
    ...actions
}: PostsTableProps) {
    const emptyCopy = searchTerm
        ? {
              title: "No posts match your search",
              body: "Try a different title, description, or author.",
          }
        : EMPTY_COPY[filterStatus];

    const selectedCount = posts.filter((post) =>
        selectedIds.has(post.id),
    ).length;
    const allSelected = posts.length > 0 && selectedCount === posts.length;

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                        <CardTitle className="flex items-center gap-2">
                            {filterStatus === "trash" ? "Trash" : "All Posts"}{" "}
                            ({posts.length})
                            {isFetching && (
                                <Loader2
                                    className="h-3.5 w-3.5 animate-spin text-muted-foreground"
                                    aria-label="Updating results"
                                />
                            )}
                        </CardTitle>
                        <CardDescription>
                            {posts.length === 0
                                ? "Nothing to show"
                                : "Post actions apply immediately; destructive actions ask for confirmation."}
                        </CardDescription>
                    </div>
                    <PostsViewControls
                        sort={sort}
                        onSortChange={onSortChange}
                        viewMode={viewMode}
                        onViewModeChange={onViewModeChange}
                    />
                </div>
            </CardHeader>
            <CardContent>
                {posts.length === 0 ? (
                    <div className="py-12 text-center">
                        <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-muted">
                            <Eye className="h-12 w-12 text-muted-foreground" />
                        </div>
                        <h3 className="mb-2 text-lg font-semibold">
                            {emptyCopy.title}
                        </h3>
                        <p className="mb-4 text-muted-foreground">
                            {emptyCopy.body}
                        </p>
                        {filterStatus === "all" && !searchTerm && (
                            <Button asChild>
                                <Link href="/admin/main/editor?mode=post">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Create New Post
                                </Link>
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="flex min-h-9 flex-wrap items-center gap-2">
                            <Checkbox
                                checked={allSelected}
                                onCheckedChange={(checked) =>
                                    onSelectAllChange(checked === true)
                                }
                                aria-label="Select all posts on this page"
                            />
                            <span className="mr-2 text-sm text-muted-foreground">
                                {selectedCount > 0
                                    ? `${selectedCount} selected`
                                    : "Select all on this page"}
                            </span>
                            {selectedCount > 0 && (
                                <PostsBulkBar
                                    count={selectedCount}
                                    inTrash={filterStatus === "trash"}
                                    busy={bulkBusy}
                                    onAction={onBulkAction}
                                />
                            )}
                        </div>

                        {viewMode === "table" ? (
                            <PostsDataTable
                                posts={posts}
                                busyPostId={busyPostId}
                                selectedIds={selectedIds}
                                onSelectChange={onSelectChange}
                                {...actions}
                            />
                        ) : (
                            <div className="space-y-4">
                                {posts.map((post) => (
                                    <PostCard
                                        key={post.id}
                                        post={post}
                                        busy={busyPostId === post.id}
                                        selected={selectedIds.has(post.id)}
                                        onSelectChange={onSelectChange}
                                        {...actions}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
