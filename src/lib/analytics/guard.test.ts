/** @jest-environment node */
import { isSameOrigin, ownHostsFor } from "./guard";

const hosts = ownHostsFor("blog.howlingmoon.dev", undefined);
const check = (headers: Record<string, string>, own = hosts) =>
    isSameOrigin(new Headers(headers), own);

describe("ownHostsFor", () => {
    it("combines the request host and SITE_URL, ignoring port and www", () => {
        expect(
            ownHostsFor("localhost:3000", "https://www.howlingmoon.dev/"),
        ).toEqual(new Set(["localhost", "howlingmoon.dev"]));
    });

    it("ignores a missing host and an unparseable SITE_URL", () => {
        expect(ownHostsFor(null, "not a url")).toEqual(new Set());
    });
});

describe("isSameOrigin", () => {
    it("trusts Sec-Fetch-Site when the browser sends it", () => {
        expect(check({ "sec-fetch-site": "same-origin" })).toBe(true);
        expect(check({ "sec-fetch-site": "cross-site" })).toBe(false);
        expect(check({ "sec-fetch-site": "same-site" })).toBe(false);
    });

    it("does not let a matching Origin override a cross-site Sec-Fetch-Site", () => {
        expect(
            check({
                "sec-fetch-site": "cross-site",
                origin: "https://blog.howlingmoon.dev",
            }),
        ).toBe(false);
    });

    it("falls back to Origin, treating www and apex alike", () => {
        expect(check({ origin: "https://blog.howlingmoon.dev" })).toBe(true);
        expect(check({ origin: "https://www.blog.howlingmoon.dev" })).toBe(true);
        expect(check({ origin: "https://evil.example.com" })).toBe(false);
        expect(check({ origin: "null" })).toBe(false);
    });

    it("rejects requests that carry neither header", () => {
        expect(check({})).toBe(false);
    });
});
