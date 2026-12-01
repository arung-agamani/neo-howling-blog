import { createExtension } from "@blocknote/core";
import { Extension, InputRule } from "@tiptap/core";
import { MARKDOWN_LINK_INPUT_REGEX, normalizeMarkdownLinkUrl } from "./markdownLink";

const MarkdownLinkRule = Extension.create({
    name: "markdownLinkShortcut",

    addInputRules() {
        return [
            new InputRule({
                find: MARKDOWN_LINK_INPUT_REGEX,
                handler: ({ state, range, match }) => {
                    const href = normalizeMarkdownLinkUrl(match[3]);
                    const { schema } = state;
                    const linkMark = schema.marks.link;
                    if (!href || !linkMark) return null;

                    // Inline code shows its characters literally.
                    const from = range.from + match[1].length;
                    if (
                        schema.marks.code &&
                        state.doc.rangeHasMark(from, range.to, schema.marks.code)
                    ) {
                        return null;
                    }

                    state.tr.replaceWith(
                        from,
                        range.to,
                        schema.text(match[2], [linkMark.create({ href })]),
                    );
                },
            }),
        ];
    },
});

/** `[text](url)` becomes a link as soon as the closing `)` is typed. */
export const markdownLinkExtension = createExtension({
    key: "markdownLinkShortcut",
    tiptapExtensions: [MarkdownLinkRule],
});
