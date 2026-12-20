import React from "react";
import { LayoutGrid, Rows3 } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { parsePostSort, type PostSort } from "@/lib/postListSort";
import { POST_VIEW_MODES, type PostViewMode } from "./types";

const SORT_OPTIONS = [
    { value: "created:desc", label: "Newest first" },
    { value: "created:asc", label: "Oldest first" },
    { value: "published:desc", label: "Recently published" },
    { value: "published:asc", label: "First published" },
    { value: "updated:desc", label: "Recently updated" },
    { value: "updated:asc", label: "Least recently updated" },
    { value: "title:asc", label: "Title A–Z" },
    { value: "title:desc", label: "Title Z–A" },
];

interface PostsViewControlsProps {
    sort: PostSort;
    onSortChange: (sort: PostSort) => void;
    viewMode: PostViewMode;
    onViewModeChange: (mode: PostViewMode) => void;
}

export default function PostsViewControls({
    sort,
    onSortChange,
    viewMode,
    onViewModeChange,
}: PostsViewControlsProps) {
    return (
        <div className="flex items-center gap-2">
            <Select
                value={`${sort.field}:${sort.order}`}
                onValueChange={(value) => {
                    const [field, order] = value.split(":");
                    onSortChange(parsePostSort(field, order));
                }}
            >
                <SelectTrigger className="w-48" aria-label="Sort posts">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {SORT_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <ToggleGroup
                type="single"
                variant="outline"
                value={viewMode}
                // Radix reports "" when the active item is clicked again.
                onValueChange={(value) => {
                    const next = POST_VIEW_MODES.find((mode) => mode === value);
                    if (next) onViewModeChange(next);
                }}
                aria-label="Post layout"
            >
                <ToggleGroupItem value="cards" aria-label="Card view">
                    <LayoutGrid className="h-4 w-4" />
                </ToggleGroupItem>
                <ToggleGroupItem value="table" aria-label="Table view">
                    <Rows3 className="h-4 w-4" />
                </ToggleGroupItem>
            </ToggleGroup>
        </div>
    );
}
