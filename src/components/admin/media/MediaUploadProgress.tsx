"use client";

import { Loader2 } from "lucide-react";

interface MediaUploadProgressProps {
    progress: number[];
}

export function MediaUploadProgress({ progress }: MediaUploadProgressProps) {
    if (progress.length === 0) return null;

    const average =
        progress.reduce((total, value) => total + value, 0) / progress.length;

    return (
        <div className="flex items-center gap-3 rounded-md border bg-muted/40 px-3 py-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            <div className="min-w-0 flex-1">
                <p className="mb-1 text-xs text-muted-foreground">
                    Uploading {progress.length} file
                    {progress.length === 1 ? "" : "s"}…{" "}
                    {Math.round(average)}%
                </p>
                <div
                    className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(average)}
                >
                    <div
                        className="h-full bg-primary transition-[width]"
                        style={{ width: `${average}%` }}
                    />
                </div>
            </div>
        </div>
    );
}
