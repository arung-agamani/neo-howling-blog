"use client";

import type { RefObject } from "react";
import { EditorAutosaveIndicator } from "./EditorAutosaveIndicator";
import type { EditorAutosaveIndicatorProps } from "./EditorAutosaveIndicator";

const WORDS_PER_MINUTE = 200;

interface EditorStatusBarProps {
    wordCount: number;
    autosaveStatus: EditorAutosaveIndicatorProps;
    /** Observed by useBottomRowFollow to keep the writing row in view. */
    barRef: RefObject<HTMLElement | null>;
}

/**
 * Sits at the end of the document in normal flow: the IntersectionObserver in
 * useBottomRowFollow scrolls the page to keep it visible while writing, so it
 * does not need to be pinned over the text.
 */
export function EditorStatusBar({
    wordCount,
    autosaveStatus,
    barRef,
}: EditorStatusBarProps) {
    const readingTime = Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));

    return (
        <footer ref={barRef} className="mt-10 border-t pt-3 pb-8">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="tabular-nums">
                    {wordCount} {wordCount === 1 ? "word" : "words"} ·{" "}
                    {readingTime} min read
                </span>
                <span className="text-xs">
                    <EditorAutosaveIndicator
                        {...autosaveStatus}
                        savedLabel="All changes saved"
                    />
                </span>
            </div>
        </footer>
    );
}

export default EditorStatusBar;
