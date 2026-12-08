import { readingMinutes } from "./readingTime";

const words = (count: number) => Array(count).fill("word").join(" ");

describe("readingMinutes", () => {
    it("never returns less than one minute", () => {
        expect(readingMinutes("")).toBe(1);
        expect(readingMinutes("<p>short</p>")).toBe(1);
    });

    it("counts words, not markup", () => {
        const markup = `<p class="${words(500)}">${words(400)}</p>`;
        expect(readingMinutes(markup)).toBe(2);
    });

    it("skips code blocks and scripts", () => {
        const html = `<p>${words(200)}</p><pre><code>${words(2000)}</code></pre><script>${words(2000)}</script>`;
        expect(readingMinutes(html)).toBe(1);
    });
});
