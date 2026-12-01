/**
 * Pasting a bare image link inserts the image instead of the link text,
 * matching the v1 editor.
 */

// What `<img>` renders in browsers; TIFF is deliberately absent.
const IMAGE_EXTENSIONS = [
    ".jpg",
    ".jpeg",
    ".png",
    ".gif",
    ".webp",
    ".svg",
    ".bmp",
    ".avif",
    ".ico",
];

/**
 * The URL when the pasted text is exactly one http(s) link whose path ends in
 * an image extension (query string and hash ignored); otherwise null.
 */
export function parsePastedImageUrl(text: string | null | undefined): string | null {
    const value = text?.trim();
    // Text containing spaces or lines is prose that mentions a link.
    if (!value || /\s/.test(value)) return null;
    try {
        const url = new URL(value);
        if (url.protocol !== "http:" && url.protocol !== "https:") return null;
        const path = url.pathname.toLowerCase();
        return IMAGE_EXTENSIONS.some((extension) => path.endsWith(extension))
            ? value
            : null;
    } catch {
        return null;
    }
}
