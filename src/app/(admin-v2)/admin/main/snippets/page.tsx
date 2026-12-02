"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useDeleteSnippet, useSnippets } from "@/hooks/api/useSnippets";
import type { Snippet } from "@/hooks/api/useSnippets";
import { V1_SNIPPET_EDITOR_PATH } from "@/components/admin/editor/constants";
import DeleteSnippetDialog from "@/components/admin/snippets/DeleteSnippetDialog";
import SnippetsErrorState from "@/components/admin/snippets/SnippetsErrorState";
import SnippetsLoadingState from "@/components/admin/snippets/SnippetsLoadingState";
import SnippetsStats from "@/components/admin/snippets/SnippetsStats";
import SnippetsTable from "@/components/admin/snippets/SnippetsTable";

export default function SnippetsPage() {
    const { toast } = useToast();
    const { data, isLoading, isError, refetch } = useSnippets();
    const deleteMutation = useDeleteSnippet();
    const [search, setSearch] = useState("");
    const [pendingDelete, setPendingDelete] = useState<Snippet | null>(null);

    const snippets = useMemo(
        () =>
            [...(data ?? [])].sort(
                (a, b) =>
                    new Date(b.datePosted).getTime() -
                    new Date(a.datePosted).getTime(),
            ),
        [data],
    );

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return snippets;
        return snippets.filter(
            (snippet) =>
                snippet.title.toLowerCase().includes(query) ||
                snippet.slug.toLowerCase().includes(query) ||
                (snippet.description ?? "").toLowerCase().includes(query),
        );
    }, [snippets, search]);

    const handleDelete = async () => {
        if (!pendingDelete) return;
        try {
            await deleteMutation.mutateAsync(pendingDelete.id);
            toast({ title: `Deleted “${pendingDelete.title}”` });
            setPendingDelete(null);
        } catch (error) {
            toast({
                title: "Failed to delete snippet",
                description: error instanceof Error ? error.message : undefined,
                variant: "destructive",
            });
        }
    };

    return (
        <div className="flex-1 space-y-6 p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        Snippets
                    </h1>
                    <p className="text-muted-foreground">
                        Code snippets are written in the classic editor; manage
                        the list here.
                    </p>
                </div>
                <Button asChild size="sm">
                    <Link href={V1_SNIPPET_EDITOR_PATH}>
                        New snippet
                        <ExternalLink className="ml-2 h-4 w-4" />
                    </Link>
                </Button>
            </div>

            {isLoading && <SnippetsLoadingState />}
            {isError && <SnippetsErrorState onRetry={() => void refetch()} />}

            {!isLoading && !isError && (
                <>
                    <SnippetsStats
                        total={snippets.length}
                        shown={filtered.length}
                    />

                    <div className="relative max-w-md">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search title, slug or description"
                            className="pl-9"
                            aria-label="Search snippets"
                        />
                    </div>

                    {filtered.length === 0 ? (
                        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                            {snippets.length === 0
                                ? "No snippets yet."
                                : "No snippet matches your search."}
                        </p>
                    ) : (
                        <SnippetsTable
                            snippets={filtered}
                            onDelete={setPendingDelete}
                        />
                    )}
                </>
            )}

            <DeleteSnippetDialog
                snippet={pendingDelete}
                isDeleting={deleteMutation.isPending}
                onConfirm={() => void handleDelete()}
                onCancel={() => setPendingDelete(null)}
            />
        </div>
    );
}
