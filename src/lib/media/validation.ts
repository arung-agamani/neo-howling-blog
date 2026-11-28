/**
 * Accepted MIME types for the media upload input (and the server-side config
 * mirror).
 */
export const getAcceptedFileTypes = (): string => {
    return [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
        "image/svg+xml",
        "video/mp4",
        "video/webm",
        "video/ogg",
        "audio/mpeg",
        "audio/wav",
        "audio/ogg",
        "audio/webm",
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/zip",
        "application/x-rar-compressed",
        "application/x-tar",
        "application/gzip",
    ].join(",");
};

export const validateFileSize = (
    file: File,
    maxSizeMB: number = 50,
): boolean => {
    return file.size <= maxSizeMB * 1024 * 1024;
};

export const getFileValidationError = (
    file: File,
    maxSizeMB: number = 50,
): string | null => {
    if (!validateFileSize(file, maxSizeMB)) {
        return `File size exceeds ${maxSizeMB}MB limit`;
    }
    return null;
};
