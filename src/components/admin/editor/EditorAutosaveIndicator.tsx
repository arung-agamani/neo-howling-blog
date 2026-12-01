"use client";

import { useEffect, useState } from "react";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";

export interface SaveInfo {
    at: Date;
    kind: "manual" | "autosave";
    /** Held in the user's autosave slot; the live post is unchanged. */
    toSlot?: boolean;
}

export interface EditorAutosaveIndicatorProps {
    isSaving: boolean;
    dirty: boolean;
    autosaveEnabled: boolean;
    /** An autosave timer is currently counting down. */
    isScheduled: boolean;
    /** The last autosave attempt failed and is being retried. */
    hasError: boolean;
    saveInfo: SaveInfo | null;
    intervalMs: number;
    /** Label when nothing is pending and nothing was saved this session. */
    savedLabel?: string;
}

function formatInterval(ms: number): string {
    const seconds = Math.round(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    return `${Math.round(seconds / 60)}m`;
}

function formatAgo(date: Date, now: number): string {
    const seconds = Math.max(0, Math.round((now - date.getTime()) / 1000));
    if (seconds < 5) return "just now";
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    return `${Math.round(minutes / 60)}h ago`;
}

export function EditorAutosaveIndicator({
    isSaving,
    dirty,
    autosaveEnabled,
    isScheduled,
    hasError,
    saveInfo,
    intervalMs,
    savedLabel = "Saved",
}: EditorAutosaveIndicatorProps) {
    const [now, setNow] = useState(() => Date.now());

    // Keep the relative "x ago" label fresh without re-rendering the page.
    useEffect(() => {
        if (!saveInfo) return;
        setNow(Date.now());
        const id = setInterval(() => setNow(Date.now()), 15000);
        return () => clearInterval(id);
    }, [saveInfo]);

    const ago = saveInfo ? formatAgo(saveInfo.at, now) : "";
    let label: string;
    if (isSaving) label = "Saving…";
    else if (hasError) label = "Autosave failed · retrying";
    else if (dirty && isScheduled) label = "Unsaved changes · autosave pending";
    else if (dirty && saveInfo?.toSlot)
        label = `Draft copy autosaved ${ago} · live post unchanged`;
    else if (dirty) label = "Unsaved changes";
    else if (saveInfo?.kind === "autosave") label = `Autosaved ${ago}`;
    else label = savedLabel;

    const failed = hasError && !isSaving;
    const tip = autosaveEnabled
        ? `Autosaves to the server every ${formatInterval(intervalMs)} while you edit. Published posts keep a separate copy until you save.`
        : "Autosave is unavailable right now";

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <span className="flex items-center gap-1.5">
                        <span
                            className={`h-1.5 w-1.5 rounded-full ${
                                failed
                                    ? "bg-red-500"
                                    : dirty
                                      ? "bg-amber-500"
                                      : "bg-emerald-500"
                            }`}
                        />
                        {label}
                    </span>
                </TooltipTrigger>
                <TooltipContent>{tip}</TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}

export default EditorAutosaveIndicator;
