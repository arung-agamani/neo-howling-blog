"use client";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/utils";
import type { MediaItem } from "@/types/media";
import {
    formatDimensions,
    formatFileSize,
    getThumbnailUrl,
} from "@/lib/media/format";
import { getMediaIcon, mediaTypeBadgeClass } from "./mediaIcons";

interface MediaCardProps {
    item: MediaItem;
    isSelected: boolean;
    onSelect: (id: string) => void;
    onView: (item: MediaItem) => void;
}

export function MediaCard({
    item,
    isSelected,
    onSelect,
    onView,
}: MediaCardProps) {
    const Icon = getMediaIcon(item.type);
    const thumbnailUrl = item.type === "Image" ? getThumbnailUrl(item) : "";

    return (
        <div
            className={cn(
                "group relative overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-md",
                isSelected && "ring-2 ring-primary ring-offset-1",
            )}
        >
            <div className="absolute left-2 top-2 z-10 rounded-md bg-background/90 p-0.5 shadow-sm">
                <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => onSelect(item.id)}
                    aria-label={`Select ${item.title || item.filename}`}
                />
            </div>
            <Badge
                className={cn(
                    "absolute right-2 top-2 z-10",
                    mediaTypeBadgeClass[item.type],
                )}
            >
                {item.type}
            </Badge>

            <button
                type="button"
                className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                onClick={() => onView(item)}
                aria-label={`Open details for ${item.title || item.filename}`}
            >
                <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-muted">
                    {thumbnailUrl ? (
                        // Arbitrary remote hosts are not configured for next/image.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={thumbnailUrl}
                            alt={item.altText || item.title || item.filename}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                        />
                    ) : (
                        <Icon className="h-14 w-14 text-muted-foreground/60" />
                    )}
                    {item.variants.length > 0 && (
                        <span className="absolute bottom-2 left-2 rounded bg-black/60 px-1.5 py-0.5 text-[0.65rem] text-white">
                            {item.variants.length} sizes
                        </span>
                    )}
                </div>

                <div className="space-y-1 p-3">
                    <p
                        className="truncate text-sm font-medium"
                        title={item.title || item.filename}
                    >
                        {item.title || item.filename}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{formatFileSize(item.fileSize)}</span>
                        {item.width && item.height && (
                            <span>{formatDimensions(item)}</span>
                        )}
                    </div>
                    {item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                            {item.tags.slice(0, 2).map((tag) => (
                                <Badge
                                    key={tag}
                                    variant="outline"
                                    className="px-1 py-0 text-[0.6rem]"
                                >
                                    {tag}
                                </Badge>
                            ))}
                            {item.tags.length > 2 && (
                                <span className="text-[0.6rem] text-muted-foreground">
                                    +{item.tags.length - 2}
                                </span>
                            )}
                        </div>
                    )}
                </div>
            </button>
        </div>
    );
}
