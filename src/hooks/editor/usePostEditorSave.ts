"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { postsKeys } from "@/hooks/api/usePosts";
import type { Post } from "@/hooks/api/usePosts";
import type { AutosaveOutcome } from "@/hooks/editor/usePostAutosave";
import type { PostEditorDocument } from "@/hooks/editor/usePostEditorDocument";
import type { PostBodyEditorHandle } from "@/components/editor/PostBodyEditor";
import type { SaveInfo } from "@/components/admin/editor/EditorAutosaveIndicator";
import { clearBackup } from "@/components/admin/editor/editorBackup";
import { editorPathForPost } from "@/components/admin/editor/constants";
import { slugFromTitle } from "@/utils/slug";

interface Options {
    doc: PostEditorDocument;
    bodyRef: RefObject<PostBodyEditorHandle | null>;
    titleRef: RefObject<HTMLInputElement | null>;
    /** The post id in the URL; empty for a new post. */
    postId: string;
    currentUser: { username: string } | null | undefined;
}

/**
 * Everything that writes the post to the server: manual Save, Publish /
 * Unpublish, and WordPress-style autosave. All writes share one queue so a
 * manual save during an autosave can never create the post twice.
 */
export function usePostEditorSave({
    doc,
    bodyRef,
    titleRef,
    postId,
    currentUser,
}: Options) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const {
        title,
        excerpt,
        tags,
        bannerUrl,
        slug,
        editVersionRef,
        savedSlugRef,
        setDirty,
        setIsPublished,
        recordSavedSlug,
        adoptCreatedPost: adoptInDocument,
    } = doc;

    const [isSaving, setIsSaving] = useState(false);
    const [isPublishing, setIsPublishing] = useState(false);
    const [saveInfo, setSaveInfo] = useState<SaveInfo | null>(null);

    // The id the server knows right now. It can lead the URL by a render when
    // a new post is created by autosave, so saves must read it from here.
    const postIdRef = useRef(postId);
    // Set when this editor created the post itself: it already holds the
    // content, so it must not be reloaded from the server.
    const adoptedIdRef = useRef<string | null>(null);
    const lockRef = useRef<Promise<unknown>>(Promise.resolve());

    useEffect(() => {
        postIdRef.current = postId;
    }, [postId]);

    const withSaveLock = useCallback(
        <T,>(task: () => Promise<T>): Promise<T> => {
            const run = lockRef.current.then(task, task);
            lockRef.current = run.catch(() => undefined);
            return run;
        },
        [],
    );

    const invalidatePosts = useCallback(async () => {
        await queryClient.invalidateQueries({ queryKey: postsKeys.lists() });
        await queryClient.invalidateQueries({
            queryKey: postsKeys.details(),
        });
    }, [queryClient]);

    const adoptCreatedPost = useCallback(
        (created: Post) => {
            postIdRef.current = created.id;
            adoptedIdRef.current = created.id;
            adoptInDocument(created);
            queryClient.setQueryData(postsKeys.detail(created.id), created);
            clearBackup("new");
            router.replace(editorPathForPost(created.id));
        },
        [adoptInDocument, queryClient, router],
    );

    /**
     * Persist the post and return its id, or null when validation failed.
     * Shared by Save and Publish so publishing a new post saves it first.
     */
    const persist = useCallback(
        async ({ silent = false }: { silent?: boolean } = {}) => {
            if (!currentUser) {
                toast.error("You need to be signed in to save");
                return null;
            }
            if (!title.trim()) {
                titleRef.current?.focus();
                toast.error("Give your post a title first");
                return null;
            }

            const snapshot = bodyRef.current?.getSnapshot();
            if (!snapshot) {
                toast.error("The editor is still loading");
                return null;
            }
            if (snapshot.isEmpty) {
                toast.error("Write something before saving");
                return null;
            }

            return withSaveLock(async () => {
                const id = postIdRef.current;
                const normalizedSlug = id ? slugFromTitle(slug) : "";
                if (id && slug.trim() && !normalizedSlug) {
                    toast.error("Enter a valid URL slug");
                    return null;
                }
                const linkChanged =
                    Boolean(id) &&
                    normalizedSlug.length > 0 &&
                    normalizedSlug !== savedSlugRef.current;

                const startVersion = editVersionRef.current;
                setIsSaving(true);
                try {
                    const payload = {
                        author: currentUser.username,
                        title: title.trim(),
                        description: excerpt.trim(),
                        tags,
                        bannerUrl: bannerUrl.trim() || undefined,
                        blogContent: snapshot.blogContent,
                        blogContentDelta: snapshot.blogContentDelta,
                        ...(linkChanged ? { link: normalizedSlug } : {}),
                    };

                    const response = await fetch(
                        id ? `/api/v1/posts/${id}` : "/api/v1/posts",
                        {
                            method: id ? "PATCH" : "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify(
                                id ? { id, op: "update", ...payload } : payload,
                            ),
                        },
                    );
                    const data = await response.json();

                    if (!response.ok) {
                        toast.error(data.message || "Could not save the post");
                        return null;
                    }

                    const unchanged = editVersionRef.current === startVersion;
                    let savedId = id;
                    if (id) {
                        const savedLink: string | undefined = data.data?.link;
                        if (savedLink) recordSavedSlug(savedLink);
                        if (unchanged) clearBackup(id);
                    } else {
                        savedId = data.data?.id;
                        if (savedId) adoptCreatedPost(data.data as Post);
                    }

                    if (unchanged) setDirty(false);
                    setSaveInfo({ at: new Date(), kind: "manual" });
                    await invalidatePosts();
                    if (!silent) toast.success(id ? "Saved" : "Draft created");
                    return savedId ?? null;
                } catch (error) {
                    console.error("Error saving post:", error);
                    toast.error("Something went wrong while saving");
                    return null;
                } finally {
                    setIsSaving(false);
                }
            });
        },
        [
            currentUser,
            title,
            excerpt,
            tags,
            bannerUrl,
            slug,
            bodyRef,
            titleRef,
            editVersionRef,
            savedSlugRef,
            setDirty,
            recordSavedSlug,
            withSaveLock,
            adoptCreatedPost,
            invalidatePosts,
        ],
    );

    const setPublished = useCallback(
        async (publish: boolean, id?: string) => {
            // A freshly created post has no id in this render's closure yet.
            const targetId = id ?? postIdRef.current;
            if (!targetId) return false;

            setIsPublishing(true);
            try {
                const response = await fetch(`/api/v1/posts/${targetId}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        id: targetId,
                        op: "publish",
                        isPublished: publish,
                    }),
                });
                const data = await response.json();
                if (!response.ok) {
                    toast.error(data.message || "Could not update the post");
                    return false;
                }
                // Publishing names a post that still has its provisional slug.
                const savedLink: string | undefined = data.data?.link;
                if (savedLink) recordSavedSlug(savedLink);
                setIsPublished(publish);
                await invalidatePosts();
                return true;
            } catch (error) {
                console.error("Error updating publish state:", error);
                toast.error("Something went wrong");
                return false;
            } finally {
                setIsPublishing(false);
            }
        },
        [setIsPublished, recordSavedSlug, invalidatePosts],
    );

    const handlePublish = useCallback(async () => {
        const id = await persist({ silent: true });
        if (!id) return;
        if (await setPublished(true, id)) {
            toast.success("Your post is live");
        }
    }, [persist, setPublished]);

    /**
     * Server-side autosave, WordPress style. New post: create a draft.
     * Draft: write the post row. Published: write the caller's separate
     * autosave copy, leaving the live post untouched. Validation problems
     * skip silently; network/server problems are reported as failures so the
     * scheduler can back off and retry.
     */
    const runAutosave = useCallback(
        async (
            options: { keepalive?: boolean } = {},
        ): Promise<AutosaveOutcome> => {
            if (!currentUser || !title.trim()) return "skipped";
            const snapshot = bodyRef.current?.getSnapshot();
            if (!snapshot || snapshot.isEmpty) return "skipped";

            const fields = {
                title: title.trim(),
                description: excerpt.trim(),
                tags,
                bannerUrl: bannerUrl.trim() || undefined,
                blogContent: snapshot.blogContent,
                blogContentDelta: snapshot.blogContentDelta,
            };
            const init = {
                headers: { "Content-Type": "application/json" },
                keepalive: options.keepalive,
            };

            return withSaveLock(async (): Promise<AutosaveOutcome> => {
                const id = postIdRef.current;
                const startVersion = editVersionRef.current;
                setIsSaving(true);
                try {
                    if (!id) {
                        const response = await fetch("/api/v1/posts", {
                            ...init,
                            method: "POST",
                            body: JSON.stringify({
                                author: currentUser.username,
                                ...fields,
                                autosave: true,
                            }),
                        });
                        if (!response.ok) return "failed";
                        const data = await response.json();
                        adoptCreatedPost(data.data as Post);
                        if (editVersionRef.current === startVersion) {
                            setDirty(false);
                        }
                        setSaveInfo({ at: new Date(), kind: "autosave" });
                        return "saved";
                    }

                    const response = await fetch(
                        `/api/v1/posts/${id}/autosave`,
                        { ...init, method: "PUT", body: JSON.stringify(fields) },
                    );
                    if (!response.ok) return "failed";
                    const { data } = (await response.json()) as {
                        data: {
                            changed: boolean;
                            target: "post" | "autosave";
                            savedAt: string;
                            postUpdatedAt: string | null;
                        };
                    };

                    const unchanged = editVersionRef.current === startVersion;
                    // The server holds these edits now; the browser copy is
                    // redundant unless the user kept typing meanwhile.
                    if (unchanged) clearBackup(id);
                    if (data.target === "post") {
                        if (unchanged) setDirty(false);
                        if (data.changed) {
                            queryClient.setQueryData<Post>(
                                postsKeys.detail(id),
                                (old) =>
                                    old && {
                                        ...old,
                                        ...fields,
                                        updatedAt:
                                            data.postUpdatedAt ?? old.updatedAt,
                                    },
                            );
                            void queryClient.invalidateQueries({
                                queryKey: postsKeys.lists(),
                            });
                        }
                    }
                    if (!data.changed) return "skipped";
                    setSaveInfo({
                        at: new Date(data.savedAt),
                        kind: "autosave",
                        toSlot: data.target === "autosave",
                    });
                    return "saved";
                } catch (error) {
                    console.error("Autosave failed:", error);
                    return "failed";
                } finally {
                    setIsSaving(false);
                }
            });
        },
        [
            currentUser,
            title,
            excerpt,
            tags,
            bannerUrl,
            bodyRef,
            editVersionRef,
            setDirty,
            withSaveLock,
            adoptCreatedPost,
            queryClient,
        ],
    );

    return {
        postIdRef,
        adoptedIdRef,
        isSaving,
        isPublishing,
        saveInfo,
        persist,
        setPublished,
        handlePublish,
        runAutosave,
    };
}
