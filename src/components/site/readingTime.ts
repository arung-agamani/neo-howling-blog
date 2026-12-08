const WORDS_PER_MINUTE = 200;

/** Whole minutes to read the HTML body, never less than one. */
export function readingMinutes(html: string): number {
    const text = html
        .replace(/<(script|style|pre)[\s\S]*?<\/\1>/gi, " ")
        .replace(/<[^>]+>/g, " ");
    const words = text.split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}
