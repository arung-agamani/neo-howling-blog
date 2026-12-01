"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useMergePreview, useMergeTags } from "@/hooks/api/useTags";
import type { Tag } from "@/types";

interface MergeTagsDialogProps {
    open: boolean;
    selectedTags: Tag[];
    onOpenChange: (open: boolean) => void;
    onMerged: () => void;
}

function useDebouncedValue<T>(value: T, delay = 300): T {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(timer);
    }, [value, delay]);
    return debounced;
}

export default function MergeTagsDialog({
    open,
    selectedTags,
    onOpenChange,
    onMerged,
}: MergeTagsDialogProps) {
    const { toast } = useToast();
    const mergeTags = useMergeTags();

    // Default the target to the most-used selected tag.
    const defaultTarget = useMemo(
        () =>
            [...selectedTags].sort((a, b) => b.count - a.count)[0]?.name ?? "",
        [selectedTags],
    );
    const [target, setTarget] = useState(defaultTarget);
    const [keepAsAliases, setKeepAsAliases] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (open) {
            setTarget(defaultTarget);
            setKeepAsAliases(true);
            setError(null);
        }
    }, [open, defaultTarget]);

    const normalizedTarget = target.trim().toLowerCase();
    const debouncedTarget = useDebouncedValue(normalizedTarget);
    const sourceNames = useMemo(
        () =>
            selectedTags
                .map((tag) => tag.name)
                .filter((name) => name !== normalizedTarget),
        [selectedTags, normalizedTarget],
    );
    const debouncedSources = useMemo(
        () => selectedTags.map((t) => t.name).filter((n) => n !== debouncedTarget),
        [selectedTags, debouncedTarget],
    );

    const preview = useMergePreview(
        debouncedSources,
        debouncedTarget,
        open && debouncedTarget === normalizedTarget,
    );

    const handleMerge = async () => {
        setError(null);
        try {
            const result = await mergeTags.mutateAsync({
                sourceTags: sourceNames,
                targetTag: normalizedTarget,
                keepAsAliases,
                deleteSourceTags: true,
            });
            toast({ title: "Tags merged", description: result.message });
            onMerged();
            onOpenChange(false);
        } catch (mergeError) {
            setError(
                mergeError instanceof Error
                    ? mergeError.message
                    : "Failed to merge tags",
            );
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>Merge tags</DialogTitle>
                    <DialogDescription>
                        Every post using a source tag will use the target tag
                        instead. The target may be a new name.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                        {selectedTags.map((tag) => (
                            <Badge
                                key={tag.id}
                                variant={
                                    tag.name === normalizedTarget
                                        ? "default"
                                        : "secondary"
                                }
                            >
                                {tag.name} · {tag.count}
                            </Badge>
                        ))}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="merge-target">Merge into</Label>
                        <div className="flex items-center gap-2">
                            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                            <Input
                                id="merge-target"
                                value={target}
                                onChange={(e) => setTarget(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Checkbox
                            id="merge-aliases"
                            checked={keepAsAliases}
                            onCheckedChange={(checked) =>
                                setKeepAsAliases(checked === true)
                            }
                        />
                        <Label htmlFor="merge-aliases">
                            Keep source tag names as aliases of the target
                        </Label>
                    </div>

                    <div className="rounded-md border p-3 text-sm">
                        {sourceNames.length === 0 || !normalizedTarget ? (
                            <p className="text-muted-foreground">
                                Enter a target tag name.
                            </p>
                        ) : preview.isFetching || preview.isPending ? (
                            <p className="flex items-center gap-2 text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Loading preview…
                            </p>
                        ) : preview.error ? (
                            <p className="text-destructive">
                                {preview.error.message}
                            </p>
                        ) : (
                            preview.data && (
                                <div className="space-y-1">
                                    <p>
                                        {preview.data.summary.tagsToMerge}{" "}
                                        tag(s) merged into{" "}
                                        <strong>
                                            {preview.data.targetTag.name}
                                        </strong>
                                        {preview.data.targetTag
                                            .willBeCreated && " (new tag)"}
                                    </p>
                                    <p className="text-muted-foreground">
                                        {preview.data.summary.postsToUpdate}{" "}
                                        post(s) updated; the target will have{" "}
                                        {preview.data.summary.resultingPostCount}{" "}
                                        post(s).
                                    </p>
                                    {preview.data.affectedPosts.length > 0 && (
                                        <ul className="max-h-32 list-disc overflow-y-auto pl-5 text-muted-foreground">
                                            {preview.data.affectedPosts.map(
                                                (post) => (
                                                    <li key={post.id}>
                                                        {post.title}
                                                    </li>
                                                ),
                                            )}
                                        </ul>
                                    )}
                                </div>
                            )
                        )}
                    </div>

                    {error && (
                        <p role="alert" className="text-sm text-destructive">
                            {error}
                        </p>
                    )}
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={mergeTags.isPending}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleMerge}
                        disabled={
                            mergeTags.isPending ||
                            sourceNames.length === 0 ||
                            !normalizedTarget
                        }
                    >
                        {mergeTags.isPending && (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Merge {sourceNames.length} tag
                        {sourceNames.length === 1 ? "" : "s"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
