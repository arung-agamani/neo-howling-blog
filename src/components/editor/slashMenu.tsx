import type { JSX } from "react";
import type {
    BlockNoteEditor,
    BlockSchema,
    InlineContentSchema,
    StyleSchema,
} from "@blocknote/core";
import { combineByGroup } from "@blocknote/core";
import { getDefaultReactSlashMenuItems } from "@blocknote/react";
import { EMBED_PROVIDERS } from "./embeds";
import type { EmbedProvider } from "./embeds";

/**
 * `DefaultReactSuggestionItem`, spelled out: BlockNote declares it through
 * `@blocknote/core/extensions`, which this project's `moduleResolution: node`
 * cannot resolve, so the imported type collapses to an index signature.
 */
export interface SlashMenuItem {
    title: string;
    onItemClick: () => void;
    subtext?: string;
    badge?: string;
    aliases?: string[];
    group?: string;
    icon?: JSX.Element;
    size?: "default" | "small";
}

/** Slash menu group embeds join, next to Image/Video/Audio. */
const EMBED_GROUP = "Media";

/**
 * BlockNote's default slash menu plus one entry per embed provider. Picking
 * an embed calls `onEmbed`, which asks for the URL before inserting.
 */
export function getEditorSlashMenuItems<
    B extends BlockSchema,
    I extends InlineContentSchema,
    S extends StyleSchema,
>(
    editor: BlockNoteEditor<B, I, S>,
    onEmbed: (provider: EmbedProvider) => void,
): SlashMenuItem[] {
    const embedItems: SlashMenuItem[] = EMBED_PROVIDERS.map((provider) => {
        const Icon = provider.icon;
        return {
            title: provider.title,
            subtext: provider.subtext,
            aliases: provider.aliases,
            group: EMBED_GROUP,
            icon: <Icon size={18} />,
            onItemClick: () => onEmbed(provider),
        };
    });

    return combineByGroup(
        getDefaultReactSlashMenuItems(editor) as SlashMenuItem[],
        embedItems,
    );
}
