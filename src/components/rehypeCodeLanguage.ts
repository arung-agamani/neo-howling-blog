import type { Element, Root, RootContent } from "hast";

function isElement(node: RootContent, tagName: string): node is Element {
    return node.type === "element" && node.tagName === tagName;
}

function classList(element: Element): string[] {
    const value = element.properties.className;
    if (Array.isArray(value)) return value.map(String);
    return typeof value === "string" ? value.split(/\s+/) : [];
}

function visitPre(node: Root | Element): void {
    for (const child of node.children) {
        if (child.type !== "element") continue;
        if (child.tagName !== "pre") {
            visitPre(child);
            continue;
        }

        const language = child.properties.dataLanguage;
        if (typeof language !== "string" || !language) continue;
        for (const code of child.children) {
            if (!isElement(code, "code")) continue;
            const classes = classList(code);
            if (classes.some((name) => name.startsWith("language-"))) continue;
            code.properties.className = [...classes, `language-${language}`];
        }
    }
}

/**
 * Copies `<pre data-language="x">` onto its `<code>` as `language-x`, the
 * marker rehype-highlight reads. v2 posts saved before the clean HTML kept
 * the class on `<code>` carry the language only on `<pre>`.
 */
export default function rehypeCodeLanguage() {
    return (tree: Root) => visitPre(tree);
}
