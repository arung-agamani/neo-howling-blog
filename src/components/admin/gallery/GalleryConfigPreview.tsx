import React from "react";
import { buildBackgroundStyle } from "@/utils/galleryBackground";
import type { GalleryBackground } from "@/types/GalleryConfig";

/** Mirrors how the public gallery paints its background. */
export default function GalleryConfigPreview({
    background,
}: {
    background: GalleryBackground;
}) {
    return (
        <div
            className="relative h-40 w-full overflow-hidden rounded-md border"
            style={buildBackgroundStyle(background)}
            role="img"
            aria-label="Gallery background preview"
        >
            {background.type === "image" && background.overlay?.enabled && (
                <div
                    className="absolute inset-0"
                    style={{ backgroundColor: background.overlay.color }}
                />
            )}
            <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xs font-medium text-white/70 drop-shadow">
                    Gallery background preview
                </span>
            </div>
        </div>
    );
}
