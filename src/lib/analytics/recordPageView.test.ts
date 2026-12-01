/** @jest-environment node */
import type { NextRequest } from "next/server";

const scheduled: (() => Promise<void>)[] = [];
const create = jest.fn();
const getToken = jest.fn();

jest.mock("next/server", () => ({
    after: (task: () => Promise<void>) => scheduled.push(task),
}));
jest.mock("next-auth/jwt", () => ({ getToken: (...args: unknown[]) => getToken(...args) }));
jest.mock("@/utils/prisma", () => ({
    __esModule: true,
    default: { pageView: { create: (...args: unknown[]) => create(...args) } },
}));

import { recordPageView } from "./recordPageView";

const ownHosts = new Set(["blog.howlingmoon.dev"]);
const DESKTOP_UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36";

// recordPageView only reads headers; a real Request has them.
const requestWith = (headers: Record<string, string> = {}) =>
    new Request("http://localhost/api/v2/analytics/track", {
        method: "POST",
        headers: { "user-agent": DESKTOP_UA, ...headers },
    }) as NextRequest;

async function record(
    input: Parameters<typeof recordPageView>[1],
    headers?: Record<string, string>,
) {
    await recordPageView(requestWith(headers), input, ownHosts);
    for (const task of scheduled.splice(0)) await task();
}

const written = () => create.mock.calls[0][0].data;

beforeEach(() => {
    jest.clearAllMocks();
    scheduled.length = 0;
    getToken.mockResolvedValue(null);
    process.env.ANALYTICS_SECRET = "test-secret";
    jest.spyOn(console, "warn").mockImplementation(() => {});
    jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
    jest.restoreAllMocks();
    delete process.env.ANALYTICS_SECRET;
});

describe("recordPageView", () => {
    it("skips signed-in admin and editor sessions", async () => {
        for (const role of ["admin", "editor"]) {
            getToken.mockResolvedValueOnce({ role });
            await record({ path: "/post/a", viewId: "abcd1234efgh" });
        }
        expect(create).not.toHaveBeenCalled();
    });

    it("records visitors and signed-in users with other roles", async () => {
        getToken.mockResolvedValueOnce({ role: "user" });
        await record({ path: "/post/a", viewId: "abcd1234efgh" });
        expect(create).toHaveBeenCalledTimes(1);
    });

    it("records the view when the session check throws", async () => {
        getToken.mockRejectedValueOnce(new Error("no secret"));
        await record({ path: "/post/a", viewId: "abcd1234efgh" });
        expect(create).toHaveBeenCalledTimes(1);
    });

    it("keeps referrer, channel and utm only for entry views", async () => {
        const common = {
            path: "/post/a",
            viewId: "abcd1234efgh",
            referrer: "https://www.google.com/search?q=x",
            utm: { source: "nl", medium: "email", campaign: "dec" },
        };

        await record({ ...common, isEntry: false });
        expect(written()).toMatchObject({
            isEntry: false,
            referrer: undefined,
            channel: undefined,
            utmSource: undefined,
        });

        create.mockClear();
        await record({ ...common, isEntry: true });
        expect(written()).toMatchObject({
            isEntry: true,
            referrer: "https://www.google.com/search",
            referrerDomain: "google.com",
            channel: "email",
            utmSource: "nl",
            utmCampaign: "dec",
        });
    });

    it("stores a normalised path and a daily visitor hash, never the raw ip", async () => {
        await record(
            { path: "/post/a/?utm_source=x", viewId: "abcd1234efgh" },
            { "x-forwarded-for": "203.0.113.7, 10.0.0.1" },
        );
        const data = written();
        expect(data.path).toBe("/post/a");
        expect(data.visitorId).toMatch(/^[0-9a-f]{32}$/);
        expect(JSON.stringify(data)).not.toContain("203.0.113.7");
    });

    it("records a null visitor id when ANALYTICS_SECRET is missing", async () => {
        delete process.env.ANALYTICS_SECRET;
        await record({ path: "/", viewId: "abcd1234efgh" });
        expect(written().visitorId).toBeNull();
    });

    it("flags bots, truncates the user agent and validates the country", async () => {
        await record(
            { path: "/", viewId: "abcd1234efgh" },
            {
                "user-agent": `Googlebot/2.1 ${"x".repeat(400)}`,
                "x-vercel-ip-country": "SG",
            },
        );
        expect(written()).toMatchObject({ isBot: true, country: "SG" });
        expect(written().userAgent).toHaveLength(256);

        create.mockClear();
        await record(
            { path: "/", viewId: "abcd1234efgh" },
            { "x-vercel-ip-country": "<script>" },
        );
        expect(written()).toMatchObject({ isBot: false, country: null });
    });

    it("does not throw when the database write fails", async () => {
        create.mockRejectedValueOnce(new Error("db down"));
        await expect(
            record({ path: "/", viewId: "abcd1234efgh" }),
        ).resolves.toBeUndefined();
    });
});
