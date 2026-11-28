"use client";

import { Download, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/utils";
import type { MediaItem } from "@/types/media";
import {
    formatDate,
    formatDimensions,
    formatFileSize,
    getThumbnailUrl,
} from "@/lib/media/format";
import { getMediaIcon, mediaTypeBadgeClass } from "./mediaIcons";

interface MediaTableProps {
    items: MediaItem[];
    selectedItems: Set<string>;
    onSelectItem: (id: string) => void;
    onSelectAll: () => void;
    onViewItem: (item: MediaItem) => void;
    onDownloadItem: (item: MediaItem) => void;
}

export function MediaTable({
    items,
    selectedItems,
    onSelectItem,
    onSelectAll,
    onViewItem,
    onDownloadItem,
}: MediaTableProps) {
    const allSelected =
        items.length > 0 && selectedItems.size === items.length;
    const someSelected =
        selectedItems.size > 0 && selectedItems.size < items.length;

    return (
        <div className="overflow-x-auto rounded-lg border bg-card">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-10">
                            <Checkbox
                                checked={
                                    allSelected
                                        ? true
                                        : someSelected
                                          ? "indeterminate"
                                          : false
                                }
                                onCheckedChange={onSelectAll}
                                aria-label="Select all media"
                            />
                        </TableHead>
                        <TableHead>File</TableHead>
                        <TableHead className="hidden md:table-cell">
                            Type
                        </TableHead>
                        <TableHead className="hidden lg:table-cell">
                            Size
                        </TableHead>
                        <TableHead className="hidden lg:table-cell">
                            Dimensions
                        </TableHead>
                        <TableHead className="hidden md:table-cell">
                            Uploaded
                        </TableHead>
                        <TableHead className="w-24 text-right">
                            Actions
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {items.map((item) => {
                        const Icon = getMediaIcon(item.type);
                        const thumbnailUrl =
                            item.type === "Image"
                                ? getThumbnailUrl(item)
                                : "";

                        return (
                            <TableRow
                                key={item.id}
                                className="cursor-pointer"
                                data-state={
                                    selectedItems.has(item.id)
                                        ? "selected"
                                        : undefined
                                }
                                onClick={() => onViewItem(item)}
                            >
                                <TableCell
                                    onClick={(event) => event.stopPropagation()}
                                >
                                    <Checkbox
                                        checked={selectedItems.has(item.id)}
                                        onCheckedChange={() =>
                                            onSelectItem(item.id)
                                        }
                                        aria-label={`Select ${item.title || item.filename}`}
                                    />
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded bg-muted">
                                            {thumbnailUrl ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img
                                                    src={thumbnailUrl}
                                                    alt={
                                                        item.altText ||
                                                        item.title ||
                                                        item.filename
                                                    }
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <Icon className="h-5 w-5 text-muted-foreground" />
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <p
                                                className="truncate text-sm font-medium"
                                                title={
                                                    item.title || item.filename
                                                }
                                            >
                                                {item.title || item.filename}
                                            </p>
                                            <p
                                                className="truncate text-xs text-muted-foreground"
                                                title={item.filename}
                                            >
                                                {item.filename}
                                            </p>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell className="hidden md:table-cell">
                                    <Badge
                                        className={cn(
                                            mediaTypeBadgeClass[item.type],
                                        )}
                                    >
                                        {item.type}
                                    </Badge>
                                </TableCell>
                                <TableCell className="hidden text-sm lg:table-cell">
                                    {formatFileSize(item.fileSize)}
                                </TableCell>
                                <TableCell className="hidden text-sm lg:table-cell">
                                    {item.width && item.height
                                        ? formatDimensions(item)
                                        : "—"}
                                </TableCell>
                                <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                                    {formatDate(item.uploadedAt)}
                                </TableCell>
                                <TableCell
                                    className="text-right"
                                    onClick={(event) => event.stopPropagation()}
                                >
                                    <div className="flex justify-end gap-1">
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`View ${item.title || item.filename}`}
                                                    onClick={() =>
                                                        onViewItem(item)
                                                    }
                                                >
                                                    <Eye />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>View</TooltipContent>
                                        </Tooltip>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Download ${item.filename}`}
                                                    onClick={() =>
                                                        onDownloadItem(item)
                                                    }
                                                >
                                                    <Download />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                Download
                                            </TooltipContent>
                                        </Tooltip>
                                    </div>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
        </div>
    );
}
