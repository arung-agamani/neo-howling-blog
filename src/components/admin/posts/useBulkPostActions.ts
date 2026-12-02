import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import {
    usePurgePost,
    useSetPostDeleted,
    useSetPostPublished,
} from "@/hooks/api/usePosts";
import { eligiblePosts, formatBulkResult } from "./bulkActions";
import type { BulkPostAction, Post } from "./types";

/**
 * Applies one action to several posts through the per-post endpoints.
 * Resolves with the ids that succeeded so the caller can drop them from its
 * selection while keeping the failed ones selected for a retry.
 */
export function useBulkPostActions() {
    const { toast } = useToast();
    const [isRunning, setIsRunning] = useState(false);
    const setPublished = useSetPostPublished();
    const setDeleted = useSetPostDeleted();
    const purge = usePurgePost();

    const apply = (action: BulkPostAction, post: Post): Promise<unknown> => {
        switch (action) {
            case "publish":
                return setPublished.mutateAsync({
                    id: post.id,
                    isPublished: true,
                });
            case "unpublish":
                return setPublished.mutateAsync({
                    id: post.id,
                    isPublished: false,
                });
            case "trash":
                return setDeleted.mutateAsync({ id: post.id, deleted: true });
            case "restore":
                return setDeleted.mutateAsync({ id: post.id, deleted: false });
            case "purge":
                return purge.mutateAsync(post.id);
        }
    };

    const run = async (
        action: BulkPostAction,
        selected: Post[],
    ): Promise<string[]> => {
        const targets = eligiblePosts(action, selected);
        if (targets.length === 0) {
            toast({ title: "Nothing to change for the selected posts" });
            return [];
        }

        setIsRunning(true);
        const results = await Promise.allSettled(
            targets.map((post) => apply(action, post)),
        );
        setIsRunning(false);

        const succeeded = targets
            .filter((_, index) => results[index].status === "fulfilled")
            .map((post) => post.id);
        const failed = targets.length - succeeded.length;
        toast({
            title: formatBulkResult(action, succeeded.length, failed),
            variant: failed > 0 ? "destructive" : "default",
        });
        return succeeded;
    };

    return { run, isRunning };
}
