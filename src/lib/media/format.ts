import type { MediaItem, MediaType, MediaVariant, VariantInfo } from "@/types/media";

/**
 * Format bytes to human-readable file size.
 */
export const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
};

/**
 * Format date string to a readable timestamp.
 */
export const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
};

/**
 * Format date to relative time (e.g. "2 hours ago").
 */
export const formatRelativeTime = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return "Just now";
    if (diffMin < 60) return `${diffMin} minute${diffMin > 1 ? "s" : ""} ago`;
    if (diffHour < 24) return `${diffHour} hour${diffHour > 1 ? "s" : ""} ago`;
    if (diffDay < 7) return `${diffDay} day${diffDay > 1 ? "s" : ""} ago`;
    return formatDate(dateString);
};

/**
 * Human-readable label for a media type.
 */
export const getMediaTypeLabel = (type: MediaType): string => {
    switch (type) {
        case "Image":
            return "Image";
        case "Video":
            return "Video";
        case "Audio":
            return "Audio";
        case "Document":
            return "Document";
        case "Archive":
            return "Archive";
        default:
            return "Other";
    }
};

/**
 * Thumbnail URL for a media item, falling back to the original image.
 */
export const getThumbnailUrl = (item: MediaItem): string => {
    if (item.type !== "Image") return "";

    const thumbnail = item.variants.find((variant) => variant.name === "thumbnail");
    if (thumbnail) return thumbnail.url;

    const medium = item.variants.find((variant) => variant.name === "medium");
    if (medium) return medium.url;

    return item.url;
};

/**
 * URL for a medium-sized preview (detail panel, banner preview). Vector and
 * animated images keep the original; everything else prefers a generated
 * variant so the full-size file is not downloaded just to be looked at.
 */
export const getPreviewUrl = (item: MediaItem): string => {
    if (item.type !== "Image") return "";
    if (item.mimeType === "image/svg+xml" || item.mimeType === "image/gif") {
        return item.url;
    }
    const variant =
        item.variants.find((v) => v.name === "medium") ??
        item.variants.find((v) => v.name === "large");
    return variant?.url ?? item.url;
};

/**
 * Find a variant by name.
 */
export const getVariantByName = (
    item: MediaItem,
    name: string,
): MediaVariant | undefined => {
    return item.variants.find((variant) => variant.name === name);
};

/**
 * Human-readable label for a variant name.
 */
export const formatVariantName = (name: string): string => {
    const labels: Record<string, string> = {
        thumbnail: "Thumbnail (150×150)",
        medium: "Medium (300×300)",
        medium_large: "Medium Large (768px)",
        large: "Large (1024×1024)",
        "2048x2048": "2K (2048×2048)",
    };
    return labels[name] || name;
};

/**
 * Display information for a variant.
 */
export const getVariantInfo = (variant: MediaVariant): VariantInfo => {
    const dimensions =
        variant.width && variant.height
            ? `${variant.width} × ${variant.height}`
            : "Unknown";

    return {
        name: variant.name,
        label: formatVariantName(variant.name),
        url: variant.url,
        dimensions,
        size: formatFileSize(variant.fileSize),
    };
};

/**
 * Display information for all variants of an item.
 */
export const getVariantsInfo = (item: MediaItem): VariantInfo[] => {
    return item.variants.map(getVariantInfo);
};

/**
 * Format an item's dimensions.
 */
export const formatDimensions = (item: MediaItem): string => {
    if (item.width && item.height) {
        return `${item.width} × ${item.height}`;
    }
    return "Unknown";
};

/**
 * Format a duration in seconds as `m:ss` or `h:mm:ss`.
 */
export const formatDuration = (seconds?: number): string => {
    if (!seconds) return "Unknown";

    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hrs > 0) {
        return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins}:${secs.toString().padStart(2, "0")}`;
};

export const isImage = (item: MediaItem): boolean => item.type === "Image";

export const isVideo = (item: MediaItem): boolean => item.type === "Video";

export const isAudio = (item: MediaItem): boolean => item.type === "Audio";

export const isDocument = (item: MediaItem): boolean =>
    item.type === "Document";

/**
 * Whether the item supports resize/optimize/convert.
 */
export const supportsImageProcessing = (item: MediaItem): boolean =>
    item.type === "Image";

/**
 * Whether the item supports generated variants.
 */
export const supportsVariants = (item: MediaItem): boolean =>
    item.type === "Image";

/**
 * Uppercase file extension, without the dot.
 */
export const getFileExtension = (filename: string): string => {
    const parts = filename.split(".");
    return parts.length > 1 ? parts.pop()?.toUpperCase() || "" : "";
};

/**
 * Truncate a filename while keeping its extension.
 */
export const truncateFilename = (
    filename: string,
    maxLength: number = 30,
): string => {
    if (filename.length <= maxLength) return filename;

    const ext = getFileExtension(filename);
    const nameWithoutExt = filename.slice(0, filename.lastIndexOf("."));
    const truncatedLength = maxLength - ext.length - 4;

    return `${nameWithoutExt.slice(0, truncatedLength)}...${ext ? `.${ext}` : ""}`;
};

/**
 * Convert the UI filter value to the value expected by the API.
 */
export const filterTypeToApiType = (filter: string): string | undefined => {
    if (filter === "all") return undefined;
    return filter;
};

/**
 * Generate a URL-safe slug from a string.
 */
export const generateSlug = (text: string): string => {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
};

/**
 * Copy text to the clipboard, with a legacy fallback.
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        document.body.appendChild(textArea);
        textArea.select();
        try {
            document.execCommand("copy");
            return true;
        } catch {
            return false;
        } finally {
            document.body.removeChild(textArea);
        }
    }
};

/**
 * Trigger a browser download for a URL.
 */
export const downloadFile = (url: string, filename: string): void => {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};
