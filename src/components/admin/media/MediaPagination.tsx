"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils";

interface MediaPaginationProps {
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    disabled?: boolean;
}

function pageWindow(page: number, totalPages: number): Array<number | "gap"> {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const pages: Array<number | "gap"> = [1];
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);

    if (start > 2) pages.push("gap");
    for (let current = start; current <= end; current++) pages.push(current);
    if (end < totalPages - 1) pages.push("gap");
    pages.push(totalPages);

    return pages;
}

export function MediaPagination({
    page,
    totalPages,
    onPageChange,
    disabled = false,
}: MediaPaginationProps) {
    if (totalPages <= 1) return null;

    return (
        <nav
            className="flex flex-wrap items-center justify-center gap-1 border-t p-3"
            aria-label="Media pagination"
        >
            <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(page - 1)}
                disabled={disabled || page <= 1}
            >
                <ChevronLeft />
                Previous
            </Button>

            {pageWindow(page, totalPages).map((entry, index) =>
                entry === "gap" ? (
                    <span
                        key={`gap-${index}`}
                        className="px-2 text-sm text-muted-foreground"
                    >
                        …
                    </span>
                ) : (
                    <Button
                        key={entry}
                        variant={entry === page ? "default" : "ghost"}
                        size="sm"
                        className={cn("min-w-9", entry === page && "pointer-events-none")}
                        aria-current={entry === page ? "page" : undefined}
                        onClick={() => onPageChange(entry)}
                        disabled={disabled}
                    >
                        {entry}
                    </Button>
                ),
            )}

            <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(page + 1)}
                disabled={disabled || page >= totalPages}
            >
                Next
                <ChevronRight />
            </Button>
        </nav>
    );
}
