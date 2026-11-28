"use client";

import { LayoutGrid, List, RefreshCw, Search, Upload } from "lucide-react";
import type { UseFormRegister } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import type { FilterType, ViewMode } from "@/types/media";
import type { MediaFilterForm } from "@/hooks/media/useMediaLibrary";

interface MediaToolbarProps {
    register: UseFormRegister<MediaFilterForm>;
    totalItems: number;
    isLoading: boolean;
    filterType: FilterType;
    viewMode: ViewMode;
    onFilterChange: (value: FilterType) => void;
    onViewModeChange: (mode: ViewMode) => void;
    onRefresh: () => void;
    onUploadClick: () => void;
}

export function MediaToolbar({
    register,
    totalItems,
    isLoading,
    filterType,
    viewMode,
    onFilterChange,
    onViewModeChange,
    onRefresh,
    onUploadClick,
}: MediaToolbarProps) {
    return (
        <div className="flex flex-col gap-3 border-b bg-background p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                        Media Library
                    </h1>
                    {totalItems > 0 && (
                        <Badge variant="outline">
                            {totalItems} item{totalItems === 1 ? "" : "s"}
                        </Badge>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="outline"
                                size="icon"
                                aria-label="Refresh media"
                                onClick={onRefresh}
                                disabled={isLoading}
                            >
                                <RefreshCw
                                    className={isLoading ? "animate-spin" : ""}
                                />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>Refresh</TooltipContent>
                    </Tooltip>
                    <Button onClick={onUploadClick}>
                        <Upload />
                        Upload files
                    </Button>
                </div>
            </div>

            <div className="flex flex-col gap-2 md:flex-row md:items-center">
                <div className="relative min-w-0 flex-1 md:max-w-md">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search media…"
                        className="pl-9"
                        {...register("search")}
                    />
                </div>

                <Select
                    value={filterType}
                    onValueChange={(value) =>
                        onFilterChange(value as FilterType)
                    }
                >
                    <SelectTrigger
                        className="w-full md:w-40"
                        aria-label="Filter media by type"
                    >
                        <SelectValue placeholder="All media" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All media</SelectItem>
                        <SelectItem value="Image">Images</SelectItem>
                        <SelectItem value="Video">Videos</SelectItem>
                        <SelectItem value="Audio">Audio</SelectItem>
                        <SelectItem value="Document">Documents</SelectItem>
                    </SelectContent>
                </Select>

                <ToggleGroup
                    type="single"
                    size="sm"
                    value={viewMode}
                    onValueChange={(value) => {
                        if (value) onViewModeChange(value as ViewMode);
                    }}
                    aria-label="View mode"
                >
                    <ToggleGroupItem value="grid" aria-label="Grid view">
                        <LayoutGrid />
                    </ToggleGroupItem>
                    <ToggleGroupItem value="list" aria-label="List view">
                        <List />
                    </ToggleGroupItem>
                </ToggleGroup>
            </div>
        </div>
    );
}
