import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** Props an embed stores on its block; every prop is a string. */
export type EmbedBlockProps = Record<string, string>;

/**
 * One kind of embed (YouTube, X/Twitter, …): how the writer finds it in the
 * slash menu, how a pasted link becomes block props, and what the insert
 * dialog shows. The block that renders it lives in `schema.ts`.
 *
 * Adding a provider:
 * 1. create its block spec and add it to `editorSchema` under `type`;
 * 2. describe it here and append it to `EMBED_PROVIDERS` in `index.ts`.
 * The slash menu entry, insert dialog, and paste-a-link support follow.
 */
export interface EmbedProvider<P extends EmbedBlockProps = EmbedBlockProps> {
    /** Block type in `editorSchema` that this embed inserts. */
    type: string;
    /** Display name, e.g. "YouTube". */
    title: string;
    /** One-line description shown under the slash menu entry. */
    subtext: string;
    /** Extra slash menu search terms. */
    aliases: string[];
    icon: LucideIcon;
    dialog: {
        title: string;
        description: string;
        inputLabel: string;
        placeholder: string;
        /** Shown under the input while the URL is valid or empty. */
        hint: string;
        /** Shown when the input is not a supported URL. */
        invalidMessage: string;
        submitLabel: string;
    };
    /**
     * Block props for a pasted/typed URL, or null when this provider does not
     * handle it. Must only accept URLs it can embed safely.
     */
    parse(input: string): P | null;
    /** Optional preview of the parsed embed inside the insert dialog. */
    renderPreview?(props: P): ReactNode;
}
