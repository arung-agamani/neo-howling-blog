"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PostDiagnostic } from "@/lib/postDiagnostics";

interface EditorDiagnosticsNoticeProps {
    diagnostics: PostDiagnostic[];
    /** The banner and other fixes live in the settings sheet. */
    onOpenSettings: () => void;
}

/** Warns about potential issues with the post; nothing when there are none. */
export function EditorDiagnosticsNotice({
    diagnostics,
    onOpenSettings,
}: EditorDiagnosticsNoticeProps) {
    if (diagnostics.length === 0) return null;

    return (
        <div
            role="status"
            className="mb-6 flex flex-wrap items-start gap-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm"
        >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <ul className="flex-1 space-y-1">
                {diagnostics.map((diagnostic) => (
                    <li key={diagnostic.id}>
                        <span className="font-medium">{diagnostic.label}.</span>{" "}
                        <span className="text-muted-foreground">
                            {diagnostic.detail}
                        </span>
                    </li>
                ))}
            </ul>
            <Button size="sm" variant="outline" onClick={onOpenSettings}>
                Open settings
            </Button>
        </div>
    );
}

export default EditorDiagnosticsNotice;
