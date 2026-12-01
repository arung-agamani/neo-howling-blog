/**
 * Markdown-style link shortcut: typing `[text](url)` turns into a link.
 *
 * Kept free of editor imports so the matching and URL rules are unit-testable.
 */

/**
 * Matches the text before the caret plus the typed `)`.
 * - group 1: the character before `[` (or empty at line start), so the rule
 *   can leave it in place without needing a lookbehind;
 * - a leading `!` is excluded: `![alt](url)` is an image, not a link;
 * - a backslash before `[` escapes the syntax.
 */
export const MARKDOWN_LINK_INPUT_REGEX =
    /(^|[^!\\])\[([^[\]]+)\]\(([^()\s]+)\)$/;

export interface MarkdownLinkMatch {
    /** Length of the untouched character before the link syntax (0 or 1). */
    prefixLength: number;
    text: string;
    href: string;
}

const EXPLICIT_SCHEME = /^(https?:\/\/|mailto:|tel:)/i;
const BARE_DOMAIN = /^(www\.|[a-z0-9-]+(\.[a-z0-9-]+)+)(?=[/?#:]|$)/i;

/**
 * The href to store for what the author typed, or null when it is not a URL
 * we are willing to link to (`javascript:`, a bare word, …).
 */
export function normalizeMarkdownLinkUrl(raw: string): string | null {
    const value = raw.trim();
    if (!value) return null;
    if (EXPLICIT_SCHEME.test(value)) return value;
    // Site-relative and in-page links are common for internal posts.
    if (value.startsWith("/") || value.startsWith("#")) return value;
    if (BARE_DOMAIN.test(value)) return `https://${value}`;
    return null;
}

export function matchMarkdownLink(textBeforeCaret: string): MarkdownLinkMatch | null {
    const match = MARKDOWN_LINK_INPUT_REGEX.exec(textBeforeCaret);
    if (!match) return null;
    const href = normalizeMarkdownLinkUrl(match[3]);
    if (!href) return null;
    return { prefixLength: match[1].length, text: match[2], href };
}
