"use client";

import React, { useCallback, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import PostBodyEditor from "@/components/editor/PostBodyEditor";
import { useBottomRowFollow } from "@/components/editor/useBottomRowFollow";
import type { PostBodyEditorHandle } from "@/components/editor/PostBodyEditor";
import { EditorMediaBrowser } from "@/components/admin/editor/EditorMediaBrowser";
import { EditorHeadingFields } from "@/components/admin/editor/EditorHeadingFields";
import { EditorLoadingState } from "@/components/admin/editor/EditorLoadingState";
import { EditorDiagnosticsNotice } from "@/components/admin/editor/EditorDiagnosticsNotice";
import { EditorRecoveryBanner } from "@/components/admin/editor/EditorRecoveryBanner";
import { EditorSettingsSheet } from "@/components/admin/editor/EditorSettingsSheet";
import { EditorSnippetNotice } from "@/components/admin/editor/EditorSnippetNotice";
import { EditorStatusBar } from "@/components/admin/editor/EditorStatusBar";
import { EditorTopBar } from "@/components/admin/editor/EditorTopBar";
import type { EditorAutosaveIndicatorProps } from "@/components/admin/editor/EditorAutosaveIndicator";
import { useCurrentUser } from "@/hooks/api/useAuth";
import { usePost } from "@/hooks/api/usePosts";
import { useEditorRecovery } from "@/hooks/editor/useEditorRecovery";
import { usePostAutosave } from "@/hooks/editor/usePostAutosave";
import { usePostEditorDocument } from "@/hooks/editor/usePostEditorDocument";
import { usePostEditorSave } from "@/hooks/editor/usePostEditorSave";
import { postDiagnostics } from "@/lib/postDiagnostics";

const EditorPage: React.FC = () => {
    const searchParams = useSearchParams();
    const postId = searchParams.get("id") ?? "";
    const isSnippetMode = (searchParams.get("mode") ?? "post") === "snippet";

    const { data: currentUser } = useCurrentUser();
    const { data: post, isLoading: loadingPost } = usePost(
        postId,
        !!postId && !isSnippetMode,
    );

    const bodyRef = useRef<PostBodyEditorHandle>(null);
    const titleRef = useRef<HTMLInputElement>(null);
    const statusBarRef = useRef<HTMLElement>(null);
    const mediaInsertedRef = useRef(false);

    const [settingsOpen, setSettingsOpen] = useState(false);
    const [mediaBrowserOpen, setMediaBrowserOpen] = useState(false);
    const [editorReady, setEditorReady] = useState(false);

    const doc = usePostEditorDocument(post);
    const save = usePostEditorSave({
        doc,
        bodyRef,
        titleRef,
        postId,
        currentUser,
    });
    const { recovery, restore, discard } = useEditorRecovery({
        doc,
        bodyRef,
        postId,
        post,
        postIdRef: save.postIdRef,
        adoptedIdRef: save.adoptedIdRef,
        disabled: isSnippetMode,
        editorReady,
    });

    const autosaveEnabled =
        !isSnippetMode && !loadingPost && editorReady && Boolean(currentUser);
    const autosave = usePostAutosave({
        enabled: autosaveEnabled,
        dirty: doc.dirty,
        editVersion: doc.editVersion,
        busy: save.isSaving || save.isPublishing,
        save: save.runAutosave,
    });

    // Stable callbacks: the observer must not be torn down every render.
    const getEditorElement = useCallback(
        () => bodyRef.current?.getEditorElement() ?? null,
        [],
    );
    const getStatusBarElement = useCallback(() => statusBarRef.current, []);
    const handleEditorReady = useCallback(() => setEditorReady(true), []);

    useBottomRowFollow({
        getEditorElement,
        getStatusBarElement,
        enabled: editorReady,
    });

    if (isSnippetMode) return <EditorSnippetNotice />;
    if (postId && loadingPost) return <EditorLoadingState />;

    const autosaveStatus: EditorAutosaveIndicatorProps = {
        isSaving: save.isSaving,
        dirty: doc.dirty,
        autosaveEnabled,
        isScheduled: autosave.isScheduled,
        hasError: autosave.hasError,
        saveInfo: save.saveInfo,
        intervalMs: autosave.intervalMs,
    };

    // A post this page created keeps its editor content: the key stays "new"
    // so the body is not reloaded when the URL gains the new id.
    const contentKey =
        save.adoptedIdRef.current === postId ? "new" : postId || "new";

    return (
        <div className="min-h-full">
            <EditorTopBar
                isPublished={doc.isPublished}
                isSaving={save.isSaving}
                isPublishing={save.isPublishing}
                autosaveStatus={autosaveStatus}
                onOpenSettings={() => setSettingsOpen(true)}
                onOpenMedia={() => setMediaBrowserOpen(true)}
                onSave={() => void save.persist()}
                onPublish={() => void save.handlePublish()}
            />

            {/* The document itself: one column, no chrome competing for attention. */}
            <main className="mx-auto w-full max-w-3xl px-4 pt-10">
                {recovery && (
                    <EditorRecoveryBanner
                        source={recovery.source}
                        savedAt={recovery.savedAt}
                        onRestore={restore}
                        onDiscard={() => void discard()}
                    />
                )}

                <EditorDiagnosticsNotice
                    diagnostics={postDiagnostics({ bannerUrl: doc.bannerUrl })}
                    onOpenSettings={() => setSettingsOpen(true)}
                />

                <EditorHeadingFields
                    title={doc.title}
                    excerpt={doc.excerpt}
                    tags={doc.tags}
                    titleInputRef={titleRef}
                    onTitleChange={doc.updateTitle}
                    onExcerptChange={doc.updateExcerpt}
                    onTagsChange={doc.updateTags}
                />

                <div className="mt-8">
                    <PostBodyEditor
                        ref={bodyRef}
                        contentKey={contentKey}
                        ready={!postId || !loadingPost}
                        initialDeltaJson={post?.blogContentDelta}
                        initialHtml={post?.blogContent}
                        onChange={doc.handleBodyChange}
                        onEditorReady={handleEditorReady}
                    />
                </div>

                <EditorStatusBar
                    barRef={statusBarRef}
                    wordCount={doc.wordCount}
                    autosaveStatus={autosaveStatus}
                />
            </main>

            <EditorMediaBrowser
                open={mediaBrowserOpen}
                onOpenChange={setMediaBrowserOpen}
                onInsert={(media) => {
                    mediaInsertedRef.current = true;
                    bodyRef.current?.insertMedia(media);
                }}
                onCloseAutoFocus={(event) => {
                    // After inserting, keep writing below the new block;
                    // a plain close returns focus to the Media button.
                    if (!mediaInsertedRef.current) return;
                    mediaInsertedRef.current = false;
                    event.preventDefault();
                    bodyRef.current?.focus();
                }}
            />

            <EditorSettingsSheet
                open={settingsOpen}
                onOpenChange={setSettingsOpen}
                postId={postId}
                title={doc.title}
                slug={doc.slug}
                savedSlug={doc.savedSlugRef.current}
                tags={doc.tags}
                savedTags={post?.tags ?? []}
                everPublished={Boolean(post?.publishedAt)}
                bannerUrl={doc.bannerUrl}
                isPublished={doc.isPublished}
                isPublishing={save.isPublishing}
                onSlugChange={doc.updateSlug}
                onBannerUrlChange={doc.updateBannerUrl}
                onUnpublish={() => void save.setPublished(false)}
            />
        </div>
    );
};

export default EditorPage;
