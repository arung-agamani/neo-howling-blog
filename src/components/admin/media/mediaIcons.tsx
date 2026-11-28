import {
    Archive,
    FileAudio,
    FileImage,
    FileText,
    FileVideo,
    File as FileIcon,
} from "lucide-react";
import type { ComponentType } from "react";
import type { MediaType } from "@/types/media";

export type MediaIcon = ComponentType<{ className?: string }>;

export function getMediaIcon(type: MediaType): MediaIcon {
    switch (type) {
        case "Image":
            return FileImage;
        case "Video":
            return FileVideo;
        case "Audio":
            return FileAudio;
        case "Document":
            return FileText;
        case "Archive":
            return Archive;
        default:
            return FileIcon;
    }
}

/** Tailwind classes for the media type badge, using semantic tokens. */
export const mediaTypeBadgeClass: Record<MediaType, string> = {
    Image: "border-transparent bg-blue-500/15 text-blue-700 dark:text-blue-300",
    Video: "border-transparent bg-purple-500/15 text-purple-700 dark:text-purple-300",
    Audio: "border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    Document: "border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-300",
    Archive: "border-transparent bg-slate-500/15 text-slate-700 dark:text-slate-300",
    Other: "border-transparent bg-muted text-muted-foreground",
};
