/** @jest-environment node */
import { classifySource } from "./source";

const ownHosts = new Set(["blog.howlingmoon.dev"]);
const classify = (referrer?: string, utmMedium?: string) =>
    classifySource({ referrer, utmMedium, ownHosts });

describe("classifySource", () => {
    it("is direct without a referrer", () => {
        expect(classify()).toEqual({
            referrer: null,
            referrerDomain: null,
            channel: "direct",
        });
    });

    it("treats the site's own host (with or without www) as direct", () => {
        expect(classify("https://www.blog.howlingmoon.dev/post/a")).toEqual({
            referrer: null,
            referrerDomain: null,
            channel: "direct",
        });
    });

    it("classifies search engines across country domains", () => {
        expect(classify("https://www.google.co.jp/").channel).toBe("search");
        expect(classify("https://duckduckgo.com/?q=x").channel).toBe("search");
    });

    it("does not let a lookalike host pass as a search engine", () => {
        expect(classify("https://google.evil.example.com/").channel).toBe(
            "external",
        );
    });

    it("classifies social hosts and their subdomains", () => {
        expect(classify("https://l.facebook.com/l.php?u=x").channel).toBe(
            "social",
        );
        expect(classify("https://t.co/abc").channel).toBe("social");
    });

    it("keeps other sites external, including Hacker News", () => {
        expect(classify("https://news.ycombinator.com/item?id=1")).toMatchObject({
            referrerDomain: "news.ycombinator.com",
            channel: "external",
        });
    });

    it("stores origin and path only, never the query or hash", () => {
        expect(
            classify("https://example.com/a/b?token=secret#frag").referrer,
        ).toBe("https://example.com/a/b");
    });

    it("caps the stored referrer length", () => {
        const long = `https://example.com/${"a".repeat(2000)}`;
        expect(classify(long).referrer).toHaveLength(512);
    });

    it("ignores unparseable and non-http referrers", () => {
        expect(classify("not a url").channel).toBe("direct");
        expect(classify("javascript:alert(1)").channel).toBe("direct");
    });

    it("lets a recognised utm_medium override the referrer", () => {
        expect(classify("https://www.google.com/", "Email").channel).toBe(
            "email",
        );
        expect(classify(undefined, "cpc").channel).toBe("paid");
        // The referrer details are still kept for external referrers.
        expect(classify("https://www.google.com/", "social")).toMatchObject({
            referrerDomain: "google.com",
            channel: "social",
        });
    });

    it("falls back to the referrer for an unrecognised utm_medium", () => {
        expect(classify("https://www.bing.com/", "weird").channel).toBe(
            "search",
        );
    });

    it("applies utm_medium even when the referrer is the site itself", () => {
        expect(
            classify("https://blog.howlingmoon.dev/", "newsletter"),
        ).toEqual({ referrer: null, referrerDomain: null, channel: "email" });
    });
});
