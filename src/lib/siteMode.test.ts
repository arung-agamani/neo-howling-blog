import {
    DEFAULT_SITE_MODE,
    parseSiteMode,
    siteModeCookie,
} from "./siteMode";

describe("parseSiteMode", () => {
    it("accepts the known modes", () => {
        expect(parseSiteMode("simple")).toBe("simple");
        expect(parseSiteMode("personality")).toBe("personality");
    });

    it("falls back to the default for missing or tampered values", () => {
        expect(parseSiteMode(undefined)).toBe(DEFAULT_SITE_MODE);
        expect(parseSiteMode(null)).toBe(DEFAULT_SITE_MODE);
        expect(parseSiteMode("Simple")).toBe(DEFAULT_SITE_MODE);
        expect(parseSiteMode("<script>")).toBe(DEFAULT_SITE_MODE);
    });
});

describe("siteModeCookie", () => {
    it("is site-wide, long-lived and not sent cross-site", () => {
        const cookie = siteModeCookie("simple");
        expect(cookie).toContain("site-mode=simple");
        expect(cookie).toContain("Path=/");
        expect(cookie).toContain("SameSite=Lax");
        expect(cookie).toMatch(/Max-Age=\d{7,}/);
    });
});
