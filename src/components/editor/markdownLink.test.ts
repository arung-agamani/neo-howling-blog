import { matchMarkdownLink, normalizeMarkdownLinkUrl } from "./markdownLink";

describe("matchMarkdownLink", () => {
    it("matches a link at the start of a line", () => {
        expect(matchMarkdownLink("[docs](https://example.com)")).toEqual({
            prefixLength: 0,
            text: "docs",
            href: "https://example.com",
        });
    });

    it("keeps the character before the link and reports its length", () => {
        expect(matchMarkdownLink("see [docs](/post/a)")).toEqual({
            prefixLength: 1,
            text: "docs",
            href: "/post/a",
        });
    });

    it("does not turn an image into a link", () => {
        expect(matchMarkdownLink("![alt](https://example.com/a.png)")).toBeNull();
    });

    it("does not fire on an escaped bracket", () => {
        expect(matchMarkdownLink("\\[docs](https://example.com)")).toBeNull();
    });

    it("rejects unsafe or non-URL targets", () => {
        expect(matchMarkdownLink("[x](javascript:alert(1))")).toBeNull();
        expect(matchMarkdownLink("[x](notaurl)")).toBeNull();
    });

    it("only fires when the closing parenthesis ends the text", () => {
        expect(matchMarkdownLink("[docs](https://example.com")).toBeNull();
    });
});

describe("normalizeMarkdownLinkUrl", () => {
    it("adds https to bare domains", () => {
        expect(normalizeMarkdownLinkUrl("example.com/a?b=1")).toBe(
            "https://example.com/a?b=1",
        );
        expect(normalizeMarkdownLinkUrl("www.example.com")).toBe(
            "https://www.example.com",
        );
    });

    it("keeps explicit schemes, mailto and in-page anchors", () => {
        expect(normalizeMarkdownLinkUrl("http://a.io")).toBe("http://a.io");
        expect(normalizeMarkdownLinkUrl("mailto:a@b.io")).toBe("mailto:a@b.io");
        expect(normalizeMarkdownLinkUrl("#section")).toBe("#section");
    });
});
