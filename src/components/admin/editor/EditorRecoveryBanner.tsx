"use client";

import { History } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EditorRecoveryBannerProps {
    source: "server" | "local";
    savedAt: Date;
    onRestore: () => void;
    onDiscard: () => void;
}

export function EditorRecoveryBanner({
    source,
    savedAt,
    onRestore,
    onDiscard,
}: EditorRecoveryBannerProps) {
    return (
        <div
            role="status"
            className="mb-6 flex flex-wrap items-center gap-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm"
        >
            <History className="h-4 w-4 shrink-0 text-amber-600" />
            <p className="flex-1">
                {source === "server"
                    ? "There is an autosave of this post that is more recent than the saved version."
                    : "Unsaved changes from this browser were found."}{" "}
                <span className="text-muted-foreground">
                    {savedAt.toLocaleString()}
                </span>
            </p>
            <div className="flex gap-2">
                <Button size="sm" onClick={onRestore}>
                    Restore
                </Button>
                <Button size="sm" variant="outline" onClick={onDiscard}>
                    Discard
                </Button>
            </div>
        </div>
    );
}

export default EditorRecoveryBanner;
