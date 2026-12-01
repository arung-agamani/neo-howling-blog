import { parsePastedImageUrl } from "./pastedImageUrl";

describe("parsePastedImageUrl", () => {
    it("accepts image links, ignoring query and case", () => {
        expect(parsePastedImageUrl("https://cdn.io/a/b.PNG?w=200#x")).toBe(
            "https://cdn.io/a/b.PNG?w=200#x",
        );
        expect(parsePastedImageUrl("  http://x.io/a.webp\n")).toBe(
            "http://x.io/a.webp",
        );
    });

    it("rejects links that are not images", () => {
        expect(parsePastedImageUrl("https://x.io/page")).toBeNull();
        expect(parsePastedImageUrl("https://x.io/a.png/view")).toBeNull();
        expect(parsePastedImageUrl("https://x.io/?file=a.png")).toBeNull();
    });

    it("rejects other schemes and non-URLs", () => {
        expect(parsePastedImageUrl("javascript:alert(1)//a.png")).toBeNull();
        expect(parsePastedImageUrl("data:image/png;base64,AAAA")).toBeNull();
        expect(parsePastedImageUrl("a.png")).toBeNull();
        expect(parsePastedImageUrl("")).toBeNull();
        expect(parsePastedImageUrl(null)).toBeNull();
    });

    it("rejects prose that merely contains an image link", () => {
        expect(parsePastedImageUrl("look https://x.io/a.png now")).toBeNull();
        expect(parsePastedImageUrl("https://x.io/a.png\nhttps://x.io/b.png")).toBeNull();
    });
});
