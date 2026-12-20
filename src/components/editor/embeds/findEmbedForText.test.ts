import { findEmbedForText } from "./index";

describe("findEmbedForText", () => {
    it("turns a bare YouTube link into youtube block props", () => {
        expect(
            findEmbedForText("  https://youtu.be/dQw4w9WgXcQ?t=42\n"),
        ).toMatchObject({
            provider: { type: "youtube" },
            props: {
                videoId: "dQw4w9WgXcQ",
                url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            },
        });
    });

    it.each([
        ["prose mentioning a link", "watch https://youtu.be/dQw4w9WgXcQ"],
        ["two links", "https://youtu.be/dQw4w9WgXcQ\nhttps://youtu.be/dQw4w9WgXcQ"],
        ["an unsupported site", "https://vimeo.com/76979871"],
        ["an image link", "https://example.com/cat.png"],
        ["empty text", "   "],
    ])("ignores %s", (_case, text) => {
        expect(findEmbedForText(text)).toBeNull();
    });
});
