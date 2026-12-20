import type { EmbedBlockProps, EmbedProvider } from "./types";
import { youtubeEmbed } from "./youtube";

export type { EmbedBlockProps, EmbedProvider } from "./types";

/**
 * Every embed the editor offers, in slash menu order. See `EmbedProvider`
 * for how to add one.
 */
export const EMBED_PROVIDERS: readonly EmbedProvider[] = [youtubeEmbed];

/**
 * The embed for pasted text that is exactly one supported link, or null.
 * Text with spaces or several lines is prose that mentions a link.
 */
export function findEmbedForText(
    text: string | null | undefined,
    providers: readonly EmbedProvider[] = EMBED_PROVIDERS,
): { provider: EmbedProvider; props: EmbedBlockProps } | null {
    const value = text?.trim();
    if (!value || /\s/.test(value)) return null;

    for (const provider of providers) {
        const props = provider.parse(value);
        if (props) return { provider, props };
    }
    return null;
}
