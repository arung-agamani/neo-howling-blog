export interface Heading {
    level: number;
    text: string;
}

export interface TocSection {
    /** Position in the heading list this was built from. */
    index: number;
    id: string;
    text: string;
    /** 0 for the top heading level used in the post, 1 for the level below. */
    depth: 0 | 1;
}

const slug = (text: string) =>
    text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

/**
 * Picks the post's top two heading levels for the contents list. Ids carry
 * the heading's position so duplicate or non-Latin titles stay unique.
 */
export function buildSections(headings: Heading[]): TocSection[] {
    const named = headings
        .map((heading, index) => ({ ...heading, index }))
        .filter((heading) => heading.text.trim() !== "");
    if (named.length === 0) return [];

    const top = Math.min(...named.map((heading) => heading.level));
    return named
        .filter((heading) => heading.level <= top + 1)
        .map(({ level, text, index }) => ({
            index,
            id: `${slug(text) || "section"}-${index}`,
            text: text.trim(),
            depth: level === top ? 0 : 1,
        }));
}
