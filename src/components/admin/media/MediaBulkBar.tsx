"use client";

import { CheckCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MediaBulkBarProps {
    selectedCount: number;
    visibleCount: number;
    onSelectAll: () => void;
    onDelete: () => void;
    disabled?: boolean;
}

export function MediaBulkBar({
    selectedCount,
    visibleCount,
    onSelectAll,
    onDelete,
    disabled = false,
}: MediaBulkBarProps) {
    if (selectedCount === 0) return null;

    return (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm">
            <span>
                {selectedCount} item{selectedCount === 1 ? "" : "s"} selected
            </span>
            <div className="flex gap-1">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onSelectAll}
                    disabled={disabled}
                >
                    <CheckCheck />
                    {selectedCount === visibleCount ? "Deselect all" : "Select all"}
                </Button>
                <Button
                    variant="destructive"
                    size="sm"
                    onClick={onDelete}
                    disabled={disabled}
                >
                    <Trash2 />
                    Delete
                </Button>
            </div>
        </div>
    );
}
