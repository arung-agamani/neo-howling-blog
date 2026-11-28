"use client";

import type { MediaItem } from "@/types/media";
import { MediaCard } from "./MediaCard";

interface MediaGridProps {
    items: MediaItem[];
    selectedItems: Set<string>;
    onSelectItem: (id: string) => void;
    onViewItem: (item: MediaItem) => void;
}

export function MediaGrid({
    items,
    selectedItems,
    onSelectItem,
    onViewItem,
}: MediaGridProps) {
    return (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {items.map((item) => (
                <MediaCard
                    key={item.id}
                    item={item}
                    isSelected={selectedItems.has(item.id)}
                    onSelect={onSelectItem}
                    onView={onViewItem}
                />
            ))}
        </div>
    );
}
