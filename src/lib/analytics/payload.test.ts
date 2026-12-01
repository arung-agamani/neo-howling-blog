/** @jest-environment node */
import {
    engagementSchema,
    legacyTrackSchema,
    MAX_ENGAGED_MS,
    normalizePath,
    readJsonBody,
    trackSchema,
} from "./payload";

const validTrack = { viewId: "abcd1234efgh", path: "/post/a" };
const jsonRequest = (body: string, headers: Record<string, string> = {}) =>
    new Request("http://localhost/x", { method: "POST", body, headers });

describe("normalizePath", () => {
    it.each([
        ["/", "/"],
        ["/post/a/", "/post/a"],
        ["/post/a//", "/post/a"],
        ["/post/a?utm_source=x#top", "/post/a"],
        ["/?utm_source=x", "/"],
        ["/Post/A", "/Post/A"],
        ["/post/%E6%97%A5%E8%A8%98", "/post/%E6%97%A5%E8%A8%98"],
    ])("%s -> %s", (input, expected) => {
        expect(normalizePath(input)).toBe(expected);
    });
});

describe("trackSchema", () => {
    it("accepts a minimal body", () => {
        expect(trackSchema.safeParse(validTrack).success).toBe(true);
    });

    it.each([
        ["a path without a leading slash", { path: "post/a" }],
        ["an over-long path", { path: `/${"a".repeat(512)}` }],
        ["a malformed postId", { postId: "not-an-object-id" }],
        ["a viewId that is too short", { viewId: "abc" }],
        ["a viewId with unsafe characters", { viewId: "abcd 1234<script>" }],
    ])("rejects %s", (_label, override) => {
        expect(trackSchema.safeParse({ ...validTrack, ...override }).success).toBe(
            false,
        );
    });

    it("truncates an over-long referrer and utm values instead of rejecting the view", () => {
        const parsed = trackSchema.parse({
            ...validTrack,
            referrer: `https://x.com/${"a".repeat(600)}`,
            utm: { medium: "m".repeat(300) },
        });
        expect(parsed.referrer).toHaveLength(512);
        expect(parsed.utm?.medium).toHaveLength(128);
    });
});

describe("legacyTrackSchema", () => {
    it("keeps only path and drops the old referrer and visitorId", () => {
        const parsed = legacyTrackSchema.parse({
            path: "/a",
            referrer: "https://google.com",
            visitorId: "x-1",
        });
        expect(parsed).toEqual({ path: "/a" });
    });
});

describe("engagementSchema", () => {
    it("clamps instead of rejecting out-of-range values", () => {
        expect(
            engagementSchema.parse({
                viewId: "abcd1234efgh",
                engagedMs: 99 * 60 * 60 * 1000,
                maxScroll: 250,
            }),
        ).toMatchObject({ engagedMs: MAX_ENGAGED_MS, maxScroll: 100 });
        expect(
            engagementSchema.parse({
                viewId: "abcd1234efgh",
                engagedMs: -5,
                maxScroll: -1,
            }),
        ).toMatchObject({ engagedMs: 0, maxScroll: 0 });
    });

    it("rounds and rejects non-finite numbers", () => {
        expect(
            engagementSchema.parse({
                viewId: "abcd1234efgh",
                engagedMs: 1234.6,
                maxScroll: 49.5,
            }),
        ).toMatchObject({ engagedMs: 1235, maxScroll: 50 });
        expect(
            engagementSchema.safeParse({
                viewId: "abcd1234efgh",
                engagedMs: Number.POSITIVE_INFINITY,
                maxScroll: 10,
            }).success,
        ).toBe(false);
    });
});

describe("readJsonBody", () => {
    it("returns parsed data for a valid body", async () => {
        const data = await readJsonBody(
            jsonRequest(JSON.stringify(validTrack)),
            trackSchema,
        );
        expect(data).toMatchObject(validTrack);
    });

    it("returns null for invalid JSON and schema violations", async () => {
        expect(await readJsonBody(jsonRequest("{nope"), trackSchema)).toBeNull();
        expect(
            await readJsonBody(jsonRequest(JSON.stringify({})), trackSchema),
        ).toBeNull();
    });

    it("rejects an oversized body by content-length and by actual size", async () => {
        const big = JSON.stringify({ ...validTrack, referrer: "x".repeat(5000) });
        expect(
            await readJsonBody(
                jsonRequest("{}", { "content-length": "999999" }),
                trackSchema,
            ),
        ).toBeNull();
        expect(await readJsonBody(jsonRequest(big), trackSchema)).toBeNull();
    });
});
