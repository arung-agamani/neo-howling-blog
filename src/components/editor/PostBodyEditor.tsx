"use client";

import {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from "react";
import { BlockNoteEditor, filterSuggestionItems } from "@blocknote/core";
import type { PartialBlock } from "@blocknote/core";
import {
    LinkToolbarController,
    SuggestionMenuController,
} from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import "@blocknote/shadcn/style.css";
import "./editor.css";
import { AlertCircle } from "lucide-react";
import { useUploadConfig } from "@/hooks/api/useUploadConfig";
import { useInstantImageUpload } from "./useInstantImageUpload";
import { OPTIMISTIC_UPLOAD_LIMITS } from "./uploadEditorImage";
import { EditorLinkToolbar } from "./EditorLinkToolbar";
import { editorSchema } from "./schema";
import { parsePastedImageUrl } from "./pastedImageUrl";
import { markdownLinkExtension } from "./markdownLinkExtension";
import { nameFromUrl } from "./InsertMediaDialog";
import InsertEmbedDialog from "./InsertEmbedDialog";
import { EMBED_PROVIDERS, findEmbedForText } from "./embeds";
import type { EmbedBlockProps, EmbedProvider } from "./embeds";
import { getEditorSlashMenuItems } from "./slashMenu";
import {
    buildSnapshot,
    countWords,
    resolveInitialBlocks,
} from "./postEditorUtils";
import type { EditorSnapshot } from "./postEditorUtils";

export interface PostBodyEditorChange {
    wordCount: number;
    isEmpty: boolean;
    /** `load` marks the initial hydration, so it must not mark the post dirty. */
    reason: "edit" | "load";
}

export interface PostBodyEditorHandle {
    /** Serialize the current document for saving; null before load. */
    getSnapshot: () => EditorSnapshot | null;
    /** The contenteditable element, for caret/scroll coordination. */
    getEditorElement: () => HTMLElement | null;
    /** Replace the whole document; counts as a user edit (marks dirty). */
    replaceContent: (content: {
        deltaJson?: string | null;
        html?: string | null;
    }) => void;
    /** Insert a media block at the caret (or the end of the document). */
    insertMedia: (media: {
        type: EditorMediaType;
        url: string;
        name?: string;
    }) => void;
    /** Put the caret back in the document. */
    focus: () => void;
}

export type EditorMediaType = "image" | "video" | "audio";

interface PostBodyEditorProps {
    /** Changes when a different post is opened; controls initial loading. */
    contentKey: string;
    /** False while the post query is still in flight. */
    ready: boolean;
    initialDeltaJson?: string | null;
    initialHtml?: string | null;
    onChange?: (change: PostBodyEditorChange) => void;
    /** Fires once the editor's DOM exists and is safe to measure. */
    onEditorReady?: () => void;
}

type InsertableBlock = PartialBlock<
    typeof editorSchema.blockSchema,
    typeof editorSchema.inlineContentSchema,
    typeof editorSchema.styleSchema
>;

const PostBodyEditor = forwardRef<PostBodyEditorHandle, PostBodyEditorProps>(
    function PostBodyEditor(
        {
            contentKey,
            ready,
            initialDeltaJson,
            initialHtml,
            onChange,
            onEditorReady,
        },
        ref,
    ) {
        const [uploadError, setUploadError] = useState<string | null>(null);
        const [embedProvider, setEmbedProvider] = useState<EmbedProvider>(
            EMBED_PROVIDERS[0],
        );
        const [embedOpen, setEmbedOpen] = useState(false);

        const { data: uploadConfig } = useUploadConfig("editor");
        const limits = useMemo(
            () =>
                uploadConfig
                    ? {
                          enabled: uploadConfig.config.enabled,
                          maxBytes: uploadConfig.config.maxBytes,
                          allowedMimeTypes:
                              uploadConfig.config.allowedMimeTypes,
                      }
                    : OPTIMISTIC_UPLOAD_LIMITS,
            [uploadConfig],
        );

        const { editorRef, uploadFile } = useInstantImageUpload(limits);

        // Set once the insert helper exists; the editor is created before it.
        const insertBlockRef = useRef<((block: InsertableBlock) => void) | null>(
            null,
        );

        const editor = useMemo(
            () =>
                BlockNoteEditor.create({
                    pasteHandler: ({ event, editor: target, defaultPasteHandler }) => {
                        const clipboard = event.clipboardData;
                        const hasFile = Array.from(clipboard?.items ?? []).some(
                            (item) => item.kind === "file",
                        );
                        // Over selected text a pasted URL should stay a link
                        // target, copied image files go through upload, and
                        // code blocks keep links as literal text.
                        const text =
                            !hasFile &&
                            target.prosemirrorState.selection.empty &&
                            target.getTextCursorPosition().block.type !==
                                "codeBlock"
                                ? clipboard?.getData("text/plain")
                                : null;
                        const block = text ? blockForPastedLink(text) : null;
                        if (block && insertBlockRef.current) {
                            event.preventDefault();
                            insertBlockRef.current(block);
                            return true;
                        }
                        return defaultPasteHandler();
                    },
                    schema: editorSchema,
                    extensions: [markdownLinkExtension],
                    links: {
                        // Clicking a link places the caret in it (which shows
                        // the link toolbar) instead of leaving the editor for
                        // a new tab; "Open link" in the toolbar does that.
                        onClick: () => false,
                    },
                    uploadFile,
                }),
            // eslint-disable-next-line react-hooks/exhaustive-deps
            [],
        );

        useEffect(() => {
            editorRef.current = editor;
        }, [editor, editorRef]);

        // BlockNoteView assigns `editor.domElement` during mount; wait a frame
        // so measurements and observers have a real element.
        useEffect(() => {
            const frame = requestAnimationFrame(() => {
                onEditorReady?.();
            });
            return () => cancelAnimationFrame(frame);
        }, [editor, onEditorReady]);

        // Newly inserted media can land below the fold; bring it into view so
        // the writer sees what was added.
        const revealBlock = useCallback(
            (blockId: string) => {
                const reduceMotion = window.matchMedia(
                    "(prefers-reduced-motion: reduce)",
                ).matches;
                requestAnimationFrame(() => {
                    editor.domElement
                        ?.querySelector(`[data-id="${blockId}"]`)
                        ?.scrollIntoView({
                            behavior: reduceMotion ? "auto" : "smooth",
                            block: "center",
                        });
                });
            },
            [editor],
        );

        const insertBlockAtCursor = useCallback(
            (block: InsertableBlock) => {
                let insertedId: string | undefined;
                try {
                    const cursor = editor.getTextCursorPosition().block;
                    const isEmptyParagraph =
                        Array.isArray(cursor.content) &&
                        cursor.content.length === 0;
                    insertedId = isEmptyParagraph
                        ? editor.updateBlock(cursor.id, block).id
                        : editor.insertBlocks([block], cursor, "after")[0]?.id;
                } catch {
                    const lastBlock =
                        editor.document[editor.document.length - 1];
                    insertedId = editor.insertBlocks(
                        [block],
                        lastBlock,
                        "after",
                    )[0]?.id;
                }
                if (!insertedId) return;

                // Media and embeds hold no text: continue writing below them.
                const next = editor.getNextBlock(insertedId);
                const writable =
                    next && next.content !== undefined
                        ? next
                        : editor.insertBlocks(
                              [{ type: "paragraph" }],
                              insertedId,
                              "after",
                          )[0];
                if (writable) editor.setTextCursorPosition(writable, "start");
                revealBlock(insertedId);
            },
            [editor, revealBlock],
        );

        useEffect(() => {
            insertBlockRef.current = insertBlockAtCursor;
            return () => {
                insertBlockRef.current = null;
            };
        }, [insertBlockAtCursor]);

        const openEmbedDialog = useCallback((provider: EmbedProvider) => {
            setEmbedProvider(provider);
            setEmbedOpen(true);
        }, []);

        const getSlashMenuItems = useCallback(
            async (query: string) =>
                filterSuggestionItems(
                    getEditorSlashMenuItems(editor, openEmbedDialog),
                    query,
                ),
            [editor, openEmbedDialog],
        );

        const handleInsertEmbed = (
            provider: EmbedProvider,
            props: EmbedBlockProps,
        ) => {
            insertBlockAtCursor(embedBlock(provider, props));
            setEmbedOpen(false);
        };

        useImperativeHandle(
            ref,
            () => ({
                getSnapshot: () => buildSnapshot(editor),
                getEditorElement: () => editor.domElement ?? null,
                replaceContent: ({ deltaJson, html }) => {
                    const blocks = resolveInitialBlocks(editor, deltaJson, html);
                    if (blocks) editor.replaceBlocks(editor.document, blocks);
                },
                insertMedia: ({ type, url, name }) =>
                    insertBlockAtCursor({
                        type,
                        props: { url, name: name ?? nameFromUrl(url) },
                    }),
                focus: () => editor.focus(),
            }),
            [editor, insertBlockAtCursor],
        );

        // Load once per post key, after the query resolves.
        const loadedKeyRef = useRef<string | null>(null);
        const suppressChangeRef = useRef(false);
        useEffect(() => {
            if (!ready || loadedKeyRef.current === contentKey) return;
            loadedKeyRef.current = contentKey;

            const blocks = resolveInitialBlocks(
                editor,
                initialDeltaJson,
                initialHtml,
            );
            if (!blocks) return;

            suppressChangeRef.current = true;
            try {
                editor.replaceBlocks(editor.document, blocks);
            } catch (error) {
                console.error("Failed to load stored block content", error);
                setUploadError(
                    "Stored block content could not be loaded; the HTML was used as a fallback.",
                );
                if (initialHtml?.trim()) {
                    editor.replaceBlocks(
                        editor.document,
                        editor.tryParseHTMLToBlocks(initialHtml),
                    );
                }
            }
            // Clear after the change events from the replace have fired.
            setTimeout(() => {
                suppressChangeRef.current = false;
            }, 0);
        }, [editor, ready, contentKey, initialDeltaJson, initialHtml]);

        useEffect(() => {
            const onRejected = (event: PromiseRejectionEvent) => {
                const reason = event.reason;
                const message =
                    reason instanceof Error ? reason.message : String(reason);
                if (/upload|image|media|presigned/i.test(message)) {
                    setUploadError(message);
                }
            };
            window.addEventListener("unhandledrejection", onRejected);
            return () =>
                window.removeEventListener("unhandledrejection", onRejected);
        }, []);

        const handleChange = () => {
            const blocks = editor.document;
            const words = countWords(blocks);
            onChange?.({
                wordCount: words,
                isEmpty:
                    blocks.length === 1 &&
                    blocks[0]?.type === "paragraph" &&
                    words === 0,
                reason: suppressChangeRef.current ? "load" : "edit",
            });
        };

        return (
            <div className="space-y-3">
                {uploadError && (
                    <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span className="flex-1">{uploadError}</span>
                        <button
                            type="button"
                            className="underline"
                            onClick={() => setUploadError(null)}
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                <BlockNoteView
                    editor={editor}
                    onChange={handleChange}
                    className="min-h-[50vh]"
                    linkToolbar={false}
                    slashMenu={false}
                >
                    <LinkToolbarController linkToolbar={EditorLinkToolbar} />
                    <SuggestionMenuController
                        triggerCharacter="/"
                        getItems={getSlashMenuItems}
                    />
                </BlockNoteView>

                <InsertEmbedDialog
                    provider={embedProvider}
                    open={embedOpen}
                    onOpenChange={setEmbedOpen}
                    onInsert={handleInsertEmbed}
                    onCloseAutoFocus={(event) => {
                        // Back to writing, where the slash menu was opened.
                        event.preventDefault();
                        editor.focus();
                    }}
                />
            </div>
        );
    },
);

export default PostBodyEditor;

/** The embed block for provider props; embeds are schema blocks by type. */
function embedBlock(
    provider: EmbedProvider,
    props: EmbedBlockProps,
): InsertableBlock {
    return { type: provider.type, props } as InsertableBlock;
}

/**
 * The block a pasted bare link becomes: an embed for supported providers
 * (YouTube, …), an image for image URLs, otherwise null (normal paste).
 */
function blockForPastedLink(text: string): InsertableBlock | null {
    const embed = findEmbedForText(text);
    if (embed) return embedBlock(embed.provider, embed.props);

    const imageUrl = parsePastedImageUrl(text);
    return imageUrl
        ? { type: "image", props: { url: imageUrl, name: nameFromUrl(imageUrl) } }
        : null;
}
