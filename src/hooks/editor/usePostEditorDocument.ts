"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch, RefObject, SetStateAction } from "react";
import type { Post } from "@/hooks/api/usePosts";
import type { PostBodyEditorChange } from "@/components/editor/PostBodyEditor";

export interface EditorFieldValues {
    title: string;
    description: string;
    tags: string[];
    bannerUrl?: string;
}

/** The editable document state and the operations that change it. */
export interface PostEditorDocument {
    title: string;
    excerpt: string;
    tags: string[];
    bannerUrl: string;
    slug: string;
    isPublished: boolean;
    setIsPublished: Dispatch<SetStateAction<boolean>>;
    wordCount: number;
    /** The document differs from what the server holds as the post. */
    dirty: boolean;
    setDirty: Dispatch<SetStateAction<boolean>>;
    /** Bumped on every user edit. */
    editVersion: number;
    /** Same value as `editVersion`, readable inside async callbacks. */
    editVersionRef: RefObject<number>;
    /** The slug the server has, to detect a pending URL change. */
    savedSlugRef: RefObject<string>;
    markDirty: () => void;
    updateTitle: (value: string) => void;
    updateExcerpt: (value: string) => void;
    updateTags: (value: string[]) => void;
    updateBannerUrl: (value: string) => void;
    updateSlug: (value: string) => void;
    /** Load a recovered snapshot into the fields as one edit. */
    applyFields: (fields: EditorFieldValues) => void;
    handleBodyChange: (change: PostBodyEditorChange) => void;
    /** The server confirmed this slug (after a save). */
    recordSavedSlug: (link: string) => void;
    /** Take over a post this editor just created; its content is already here. */
    adoptCreatedPost: (created: Post) => void;
}

/**
 * The editable document: metadata fields, dirty tracking, and the version
 * counter that lets autosave and saves tell "newer edits happened meanwhile".
 * Every user edit goes through `markDirty`, directly or via the `update*`
 * helpers.
 */
export function usePostEditorDocument(
    post: Post | undefined,
): PostEditorDocument {
    const [title, setTitle] = useState("");
    const [excerpt, setExcerpt] = useState("");
    const [tags, setTags] = useState<string[]>([]);
    const [bannerUrl, setBannerUrl] = useState("");
    const [slug, setSlug] = useState("");
    const [isPublished, setIsPublished] = useState(false);
    const [wordCount, setWordCount] = useState(0);
    const [dirty, setDirty] = useState(false);
    const [editVersion, setEditVersion] = useState(0);

    const editVersionRef = useRef(0);
    /** Id of the post whose fields are currently loaded into state. */
    const loadedPostRef = useRef<string | null>(null);
    /** The slug the server has, to detect a pending URL change. */
    const savedSlugRef = useRef("");

    useEffect(() => {
        editVersionRef.current = editVersion;
    }, [editVersion]);

    useEffect(() => {
        if (!post || loadedPostRef.current === post.id) return;
        loadedPostRef.current = post.id;
        setTitle(post.title ?? "");
        setExcerpt(post.description ?? "");
        setTags(post.tags ?? []);
        setBannerUrl(post.bannerUrl ?? "");
        setSlug(post.link ?? "");
        savedSlugRef.current = post.link ?? "";
        setIsPublished(Boolean(post.isPublished));
    }, [post]);

    useEffect(() => {
        if (!dirty) return;
        const warn = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = "";
        };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    const markDirty = useCallback(() => {
        setDirty(true);
        setEditVersion((v) => v + 1);
    }, []);

    const updateTitle = useCallback(
        (value: string) => {
            setTitle(value);
            markDirty();
        },
        [markDirty],
    );
    const updateExcerpt = useCallback(
        (value: string) => {
            setExcerpt(value);
            markDirty();
        },
        [markDirty],
    );
    const updateTags = useCallback(
        (value: string[]) => {
            setTags(value);
            markDirty();
        },
        [markDirty],
    );
    const updateBannerUrl = useCallback(
        (value: string) => {
            setBannerUrl(value);
            markDirty();
        },
        [markDirty],
    );
    const updateSlug = useCallback(
        (value: string) => {
            setSlug(value);
            markDirty();
        },
        [markDirty],
    );

    /** Load a recovered snapshot into the fields as one edit. */
    const applyFields = useCallback(
        (fields: EditorFieldValues) => {
            setTitle(fields.title);
            setExcerpt(fields.description);
            setTags(fields.tags ?? []);
            setBannerUrl(fields.bannerUrl ?? "");
            markDirty();
        },
        [markDirty],
    );

    const handleBodyChange = useCallback(
        (change: PostBodyEditorChange) => {
            setWordCount(change.wordCount);
            // `load` is the initial hydration and must not mark the post dirty.
            if (change.reason === "edit") markDirty();
        },
        [markDirty],
    );

    const recordSavedSlug = useCallback((link: string) => {
        setSlug(link);
        savedSlugRef.current = link;
    }, []);

    const adoptCreatedPost = useCallback((created: Post) => {
        loadedPostRef.current = created.id;
        savedSlugRef.current = created.link ?? "";
        if (created.link) setSlug(created.link);
        setIsPublished(false);
    }, []);

    return {
        title,
        excerpt,
        tags,
        bannerUrl,
        slug,
        isPublished,
        setIsPublished,
        wordCount,
        dirty,
        setDirty,
        editVersion,
        editVersionRef,
        savedSlugRef,
        markDirty,
        updateTitle,
        updateExcerpt,
        updateTags,
        updateBannerUrl,
        updateSlug,
        applyFields,
        handleBodyChange,
        recordSavedSlug,
        adoptCreatedPost,
    };
}
