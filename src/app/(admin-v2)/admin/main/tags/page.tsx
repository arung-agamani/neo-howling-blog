"use client";

import { useEffect, useMemo, useState } from "react";
import { GitMerge, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
    useDeleteTag,
    useDeleteTags,
    useReprocessTags,
    useTags,
} from "@/hooks/api/useTags";
import type {
    Tag,
    TagSortBy,
    TagSortOrder,
    TagStatusFilter,
    TagViewMode,
} from "@/types";
import TagsStatsBar from "@/components/admin/tags/TagsStatsBar";
import TagsFilters from "@/components/admin/tags/TagsFilters";
import TagsTable from "@/components/admin/tags/TagsTable";
import TagsCardGrid from "@/components/admin/tags/TagsCardGrid";
import CreateTagDialog from "@/components/admin/tags/CreateTagDialog";
import EditTagDialog from "@/components/admin/tags/EditTagDialog";
import DeleteTagDialog from "@/components/admin/tags/DeleteTagDialog";
import MergeTagsDialog from "@/components/admin/tags/MergeTagsDialog";

function useDebouncedValue<T>(value: T, delay = 300): T {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(timer);
    }, [value, delay]);
    return debounced;
}

export default function TagsPage() {
    const { toast } = useToast();

    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<TagStatusFilter>("all");
    const [sortBy, setSortBy] = useState<TagSortBy>("count");
    const [sortOrder, setSortOrder] = useState<TagSortOrder>("desc");
    const [viewMode, setViewMode] = useState<TagViewMode>("table");
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

    const [createOpen, setCreateOpen] = useState(false);
    const [mergeOpen, setMergeOpen] = useState(false);
    const [editing, setEditing] = useState<Tag | null>(null);
    const [pendingDelete, setPendingDelete] = useState<Tag[]>([]);

    const debouncedSearch = useDebouncedValue(search.trim());
    const { data, isLoading, isFetching, error } = useTags({
        search: debouncedSearch,
        status,
        sortBy,
        sortOrder,
    });

    const deleteTag = useDeleteTag();
    const deleteTags = useDeleteTags();
    const reprocess = useReprocessTags();

    const tags = useMemo(() => data?.tags ?? [], [data]);
    const stats = data?.stats;

    // Selection is by id and only counts tags the current filter still shows.
    const selectedTags = useMemo(
        () => tags.filter((tag) => selectedIds.has(tag.id)),
        [tags, selectedIds],
    );

    const toggleSelect = (tag: Tag) =>
        setSelectedIds((current) => {
            const next = new Set(current);
            if (next.has(tag.id)) next.delete(tag.id);
            else next.add(tag.id);
            return next;
        });

    const toggleAll = (checked: boolean) =>
        setSelectedIds((current) => {
            const next = new Set(current);
            for (const tag of tags) {
                if (checked) next.add(tag.id);
                else next.delete(tag.id);
            }
            return next;
        });

    const isDeleting = deleteTag.isPending || deleteTags.isPending;

    const confirmDelete = async () => {
        const targets = pendingDelete;
        try {
            if (targets.length === 1) {
                const result = await deleteTag.mutateAsync(targets[0].name);
                toast({ title: "Tag deleted", description: result.message });
            } else {
                const { deleted, failed } = await deleteTags.mutateAsync(
                    targets.map((tag) => tag.name),
                );
                if (failed.length > 0) {
                    toast({
                        title: `Deleted ${deleted} of ${targets.length} tags`,
                        description: `Could not delete: ${failed.join(", ")}`,
                        variant: "destructive",
                    });
                } else {
                    toast({ title: `Deleted ${deleted} tags` });
                }
            }
            setSelectedIds(new Set());
            setPendingDelete([]);
        } catch (deleteError) {
            toast({
                title: "Could not delete the tag",
                description:
                    deleteError instanceof Error
                        ? deleteError.message
                        : undefined,
                variant: "destructive",
            });
            setPendingDelete([]);
        }
    };

    const handleReprocess = () =>
        reprocess.mutate(undefined, {
            onSuccess: (result) =>
                toast({
                    title: "Tags recalculated",
                    description: result.message,
                }),
            onError: (reprocessError) =>
                toast({
                    title: "Could not recalculate tags",
                    description: reprocessError.message,
                    variant: "destructive",
                }),
        });

    if (!data && isLoading) {
        return (
            <div className="flex-1 space-y-6 p-6">
                <Skeleton className="h-9 w-64" />
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {[0, 1, 2, 3].map((i) => (
                        <Skeleton key={i} className="h-20" />
                    ))}
                </div>
                <Skeleton className="h-28" />
                <Skeleton className="h-64" />
            </div>
        );
    }

    if (!data && error) {
        return (
            <div className="flex-1 p-6">
                <h1 className="mb-4 text-2xl font-bold">Tags Management</h1>
                <Card>
                    <CardContent className="p-6">
                        <p className="font-semibold text-red-800">
                            Failed to load tags
                        </p>
                        <p className="text-red-600">{error.message}</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="flex-1 space-y-6 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-3xl font-bold">Tags Management</h1>
                    <p className="text-muted-foreground">
                        Create, edit, merge, and clean up the tags used by your
                        posts
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={handleReprocess}
                        disabled={reprocess.isPending}
                        title="Recalculate tag counts from posts"
                    >
                        {reprocess.isPending ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <RefreshCw className="mr-2 h-4 w-4" />
                        )}
                        Recalculate
                    </Button>
                    <Button onClick={() => setCreateOpen(true)}>
                        <Plus className="mr-2 h-4 w-4" />
                        New tag
                    </Button>
                </div>
            </div>

            <TagsStatsBar
                total={stats?.total ?? 0}
                active={stats?.active ?? 0}
                orphaned={stats?.orphaned ?? 0}
                topTag={stats?.topTags[0]}
                isLoading={isLoading}
                onOrphanedClick={() => setStatus("orphaned")}
            />

            <TagsFilters
                search={search}
                status={status}
                sortBy={sortBy}
                sortOrder={sortOrder}
                viewMode={viewMode}
                onSearchChange={setSearch}
                onStatusChange={setStatus}
                onSortByChange={setSortBy}
                onSortOrderChange={setSortOrder}
                onViewModeChange={setViewMode}
            />

            {selectedTags.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/50 px-4 py-2">
                    <span className="text-sm font-medium">
                        {selectedTags.length} selected
                    </span>
                    <div className="flex gap-2">
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={selectedTags.length < 2}
                            title={
                                selectedTags.length < 2
                                    ? "Select at least two tags to merge"
                                    : undefined
                            }
                            onClick={() => setMergeOpen(true)}
                        >
                            <GitMerge className="mr-2 h-4 w-4" />
                            Merge
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            className="text-destructive"
                            onClick={() => setPendingDelete(selectedTags)}
                        >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                        </Button>
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedIds(new Set())}
                        >
                            Clear
                        </Button>
                    </div>
                </div>
            )}

            <div
                className={isFetching ? "opacity-70 transition-opacity" : undefined}
                aria-busy={isFetching}
            >
                {tags.length === 0 ? (
                    <Card>
                        <CardContent className="p-10 text-center">
                            <p className="font-semibold">
                                {debouncedSearch || status !== "all"
                                    ? "No tags match your filters"
                                    : "No tags yet"}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {debouncedSearch || status !== "all"
                                    ? "Try a different search or status."
                                    : "Create one, or recalculate to import tags from existing posts."}
                            </p>
                        </CardContent>
                    </Card>
                ) : viewMode === "table" ? (
                    <TagsTable
                        tags={tags}
                        selectedIds={selectedIds}
                        onToggleSelect={toggleSelect}
                        onToggleAll={toggleAll}
                        onEdit={setEditing}
                        onDelete={(tag) => setPendingDelete([tag])}
                    />
                ) : (
                    <TagsCardGrid
                        tags={tags}
                        selectedIds={selectedIds}
                        onToggleSelect={toggleSelect}
                        onEdit={setEditing}
                        onDelete={(tag) => setPendingDelete([tag])}
                    />
                )}
            </div>

            <CreateTagDialog open={createOpen} onOpenChange={setCreateOpen} />

            <EditTagDialog
                tag={editing}
                onOpenChange={(open) => {
                    if (!open) setEditing(null);
                }}
                onRequestDelete={(tag) => {
                    setEditing(null);
                    setPendingDelete([tag]);
                }}
            />

            <MergeTagsDialog
                open={mergeOpen && selectedTags.length >= 2}
                selectedTags={selectedTags}
                onOpenChange={setMergeOpen}
                onMerged={() => setSelectedIds(new Set())}
            />

            <DeleteTagDialog
                tags={pendingDelete}
                isDeleting={isDeleting}
                onConfirm={confirmDelete}
                onCancel={() => setPendingDelete([])}
            />
        </div>
    );
}
