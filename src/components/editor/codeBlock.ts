import { createCodeBlockSpec } from "@blocknote/core";

/**
 * Languages offered by the code block's language picker.
 *
 * Ids are stored as-is in `<pre data-language>` / `<code class="language-…">`
 * and the public renderer highlights them with rehype-highlight, so every id
 * must be a highlight.js language name or alias from its `common` bundle.
 * Aliases let the "```ts " shortcut and pasted HTML resolve to an id.
 */
export const CODE_LANGUAGES = {
    text: { name: "Plain text", aliases: ["txt", "plaintext"] },
    bash: { name: "Bash", aliases: ["sh", "shell", "zsh", "console"] },
    c: { name: "C", aliases: ["h"] },
    cpp: { name: "C++", aliases: ["c++", "cc", "hpp"] },
    csharp: { name: "C#", aliases: ["cs", "c#"] },
    css: { name: "CSS" },
    diff: { name: "Diff", aliases: ["patch"] },
    go: { name: "Go", aliases: ["golang"] },
    graphql: { name: "GraphQL", aliases: ["gql"] },
    html: { name: "HTML / XML", aliases: ["xml", "svg", "xhtml"] },
    ini: { name: "INI / TOML", aliases: ["toml"] },
    java: { name: "Java" },
    javascript: {
        name: "JavaScript",
        aliases: ["js", "jsx", "mjs", "cjs"],
    },
    json: { name: "JSON", aliases: ["jsonc"] },
    kotlin: { name: "Kotlin", aliases: ["kt"] },
    lua: { name: "Lua" },
    markdown: { name: "Markdown", aliases: ["md"] },
    php: { name: "PHP" },
    python: { name: "Python", aliases: ["py"] },
    ruby: { name: "Ruby", aliases: ["rb"] },
    rust: { name: "Rust", aliases: ["rs"] },
    scss: { name: "SCSS" },
    sql: { name: "SQL" },
    swift: { name: "Swift" },
    typescript: {
        name: "TypeScript",
        aliases: ["ts", "tsx", "mts", "cts"],
    },
    yaml: { name: "YAML", aliases: ["yml"] },
} satisfies Record<string, { name: string; aliases?: string[] }>;

export const DEFAULT_CODE_LANGUAGE = "text";

const LANGUAGE_BY_NAME = new Map<string, string>(
    Object.entries(CODE_LANGUAGES).flatMap(([id, language]) => [
        [id, id],
        ...("aliases" in language
            ? language.aliases.map((alias): [string, string] => [alias, id])
            : []),
    ]),
);

/** The picker id for a stored or pasted language; plain text when unknown. */
export function resolveCodeLanguage(language: string | undefined): string {
    return (
        LANGUAGE_BY_NAME.get(language?.trim().toLowerCase() ?? "") ??
        DEFAULT_CODE_LANGUAGE
    );
}

const baseCodeBlock = createCodeBlockSpec({
    supportedLanguages: CODE_LANGUAGES,
    defaultLanguage: DEFAULT_CODE_LANGUAGE,
    indentLineWithTab: true,
});
const baseRender = baseCodeBlock.implementation.render!;

/**
 * BlockNote's code block with a language picker.
 *
 * Its picker throws while rendering a language outside `supportedLanguages`,
 * which pasted HTML (`<code class="language-zig">`) or older content can
 * carry. Rendering resolves the language first, so such a block shows as
 * plain text instead of breaking the editor; the stored value is untouched
 * until the writer picks another language.
 */
export const codeBlockSpec: typeof baseCodeBlock = {
    ...baseCodeBlock,
    implementation: {
        ...baseCodeBlock.implementation,
        render(block, editor) {
            const language = resolveCodeLanguage(block.props.language);
            return baseRender.call(
                this,
                language === block.props.language
                    ? block
                    : { ...block, props: { ...block.props, language } },
                editor,
            );
        },
    },
};
