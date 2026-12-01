"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Post } from "@/hooks/api/usePosts";
import type { PostEditorDocument } from "@/hooks/editor/usePostEditorDocument";
import type { PostBodyEditorHandle } from "@/components/editor/PostBodyEditor";
import {
    clearBackup,
    readBackup,
    writeBackup,
} from "@/components/admin/editor/editorBackup";
import type { BackupFields } from "@/components/admin/editor/editorBackup";

export interface RecoveryOffer {
    source: "server" | "local";
    savedAt: Date;
    fields: BackupFields;
}

interface Options {
    doc: PostEditorDocument;
    bodyRef: RefObject<PostBodyEditorHandle | null>;
    /** The post id in the URL; empty for a new post. */
    postId: string;
    post: Post | undefined;
    postIdRef: RefObject<string>;
    adoptedIdRef: RefObject<string | null>;
    disabled: boolean;
    editorReady: boolean;
}

const BACKUP_DEBOUNCE_MS = 1500;

/**
 * Two safety nets around the server autosave:
 * - a browser-side copy of unsynced edits, written shortly after each edit
 *   and removed once the server has them;
 * - a one-time offer on open to restore a newer server autosave (WordPress
 *   behaviour) or, failing that, an unsynced browser copy.
 */
export function useEditorRecovery({
    doc,
    bodyRef,
    postId,
    post,
    postIdRef,
    adoptedIdRef,
    disabled,
    editorReady,
}: Options) {
    const {
        title,
        excerpt,
        tags,
        bannerUrl,
        dirty,
        editVersion,
        applyFields,
    } = doc;

    const [recovery, setRecovery] = useState<RecoveryOffer | null>(null);
    const checkedRef = useRef<string | null>(null);

    // Browser copy. Skipped while an unresolved offer would be clobbered.
    useEffect(() => {
        if (!dirty || disabled || !editorReady || recovery) return;
        const timer = setTimeout(() => {
            const snapshot = bodyRef.current?.getSnapshot();
            if (!snapshot) return;
            if (!title.trim() && snapshot.isEmpty) return;
            writeBackup(postIdRef.current || "new", {
                title,
                description: excerpt,
                tags,
                bannerUrl: bannerUrl || undefined,
                blogContent: snapshot.blogContent,
                blogContentDelta: snapshot.blogContentDelta,
            });
        }, BACKUP_DEBOUNCE_MS);
        return () => clearTimeout(timer);
        // Each field edit bumps editVersion, so it alone drives the debounce.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editVersion, dirty]);

    const { data: serverAutosave, isLoading: loadingAutosave } = useQuery({
        queryKey: ["post-autosave", postId],
        queryFn: async () => {
            const response = await fetch(`/api/v1/posts/${postId}/autosave`);
            if (!response.ok) return null;
            const json = await response.json();
            return (json.data ?? null) as
                | (BackupFields & { updatedAt: string })
                | null;
        },
        enabled:
            Boolean(postId) && !disabled && adoptedIdRef.current !== postId,
        staleTime: Infinity,
        gcTime: 0,
        refetchOnWindowFocus: false,
        retry: false,
    });

    // Offer recovery once per opened post.
    useEffect(() => {
        if (disabled) return;
        const key = postId || "new";
        if (checkedRef.current === key) return;

        if (!postId) {
            checkedRef.current = key;
            const backup = readBackup("new");
            if (backup) {
                setRecovery({
                    source: "local",
                    savedAt: new Date(backup.savedAt),
                    fields: backup,
                });
            }
            return;
        }

        // A post this editor just created already holds its own content.
        if (adoptedIdRef.current === postId) {
            checkedRef.current = key;
            return;
        }
        if (!post || loadingAutosave) return;
        checkedRef.current = key;

        if (serverAutosave) {
            setRecovery({
                source: "server",
                savedAt: new Date(serverAutosave.updatedAt),
                fields: serverAutosave,
            });
            return;
        }
        const backup = readBackup(postId);
        const postTime = post.updatedAt ? Date.parse(post.updatedAt) : 0;
        if (backup && backup.savedAt > postTime) {
            setRecovery({
                source: "local",
                savedAt: new Date(backup.savedAt),
                fields: backup,
            });
        }
    }, [
        disabled,
        postId,
        post,
        serverAutosave,
        loadingAutosave,
        adoptedIdRef,
    ]);

    const restore = useCallback(() => {
        if (!recovery) return;
        const { fields } = recovery;
        applyFields(fields);
        bodyRef.current?.replaceContent({
            deltaJson: fields.blogContentDelta,
            html: fields.blogContent,
        });
        setRecovery(null);
    }, [recovery, applyFields, bodyRef]);

    const discard = useCallback(async () => {
        const current = recovery;
        setRecovery(null);
        if (!current) return;
        const id = postIdRef.current;
        clearBackup(id || "new");
        if (current.source === "server" && id) {
            try {
                await fetch(`/api/v1/posts/${id}/autosave`, {
                    method: "DELETE",
                });
            } catch (error) {
                console.error("Could not discard autosave:", error);
            }
        }
    }, [recovery, postIdRef]);

    return { recovery, restore, discard };
}
