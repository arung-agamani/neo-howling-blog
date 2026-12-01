import React from "react";
import { ArrowDownAZ, ArrowUpAZ, LayoutGrid, List, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type {
    TagSortBy,
    TagSortOrder,
    TagStatusFilter,
    TagViewMode,
} from "@/types";
import { SORT_LABELS, STATUS_LABELS } from "./types";

interface TagsFiltersProps {
    search: string;
    status: TagStatusFilter;
    sortBy: TagSortBy;
    sortOrder: TagSortOrder;
    viewMode: TagViewMode;
    onSearchChange: (value: string) => void;
    onStatusChange: (value: TagStatusFilter) => void;
    onSortByChange: (value: TagSortBy) => void;
    onSortOrderChange: (value: TagSortOrder) => void;
    onViewModeChange: (value: TagViewMode) => void;
}

export default function TagsFilters({
    search,
    status,
    sortBy,
    sortOrder,
    viewMode,
    onSearchChange,
    onStatusChange,
    onSortByChange,
    onSortOrderChange,
    onViewModeChange,
}: TagsFiltersProps) {
    return (
        <Card>
            <CardContent className="space-y-4 p-4">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <Input
                        placeholder="Search tags by name, description, or alias..."
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="pl-10"
                    />
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap gap-2">
                        {(Object.keys(STATUS_LABELS) as TagStatusFilter[]).map(
                            (value) => (
                                <Button
                                    key={value}
                                    size="sm"
                                    variant={
                                        status === value ? "default" : "outline"
                                    }
                                    onClick={() => onStatusChange(value)}
                                >
                                    {STATUS_LABELS[value]}
                                </Button>
                            ),
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <Select
                            value={sortBy}
                            onValueChange={(value) =>
                                onSortByChange(value as TagSortBy)
                            }
                        >
                            <SelectTrigger
                                className="w-36"
                                aria-label="Sort tags by"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {(Object.keys(SORT_LABELS) as TagSortBy[]).map(
                                    (value) => (
                                        <SelectItem key={value} value={value}>
                                            {SORT_LABELS[value]}
                                        </SelectItem>
                                    ),
                                )}
                            </SelectContent>
                        </Select>
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label={
                                sortOrder === "asc"
                                    ? "Sorted ascending"
                                    : "Sorted descending"
                            }
                            onClick={() =>
                                onSortOrderChange(
                                    sortOrder === "asc" ? "desc" : "asc",
                                )
                            }
                        >
                            {sortOrder === "asc" ? (
                                <ArrowUpAZ className="h-4 w-4" />
                            ) : (
                                <ArrowDownAZ className="h-4 w-4" />
                            )}
                        </Button>
                        <ToggleGroup
                            type="single"
                            variant="outline"
                            value={viewMode}
                            onValueChange={(value) => {
                                // Radix emits "" when the active item is clicked again.
                                if (value) onViewModeChange(value as TagViewMode);
                            }}
                        >
                            <ToggleGroupItem value="table" aria-label="Table view">
                                <List className="h-4 w-4" />
                            </ToggleGroupItem>
                            <ToggleGroupItem value="card" aria-label="Card view">
                                <LayoutGrid className="h-4 w-4" />
                            </ToggleGroupItem>
                        </ToggleGroup>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
