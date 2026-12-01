/**
 * @jest-environment jsdom
 * @jest-environment-options {"url": "https://blog.example.com/post/a?utm_source=news&utm_medium=email"}
 */
import type * as ClientModule from "./client";

type Client = typeof ClientModule;

const sendBeacon = jest.fn((..._args: unknown[]) => true);

function sent(url: string) {
    return sendBeacon.mock.calls
        .filter(([target]) => target === url)
        .map(([, body]) => JSON.parse(body as string));
}
const tracked = () => sent("/api/v2/analytics/track");
const engagement = () => sent("/api/v2/analytics/engagement");

function setVisibility(state: "visible" | "hidden") {
    Object.defineProperty(document, "visibilityState", {
        value: state,
        configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
}

function setScroll({ y, viewport, page }: { y: number; viewport: number; page: number }) {
    Object.defineProperty(window, "scrollY", { value: y, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: viewport, configurable: true });
    Object.defineProperty(document.documentElement, "scrollHeight", {
        value: page,
        configurable: true,
    });
    window.dispatchEvent(new Event("scroll"));
}

// The tracker keeps module-level state, so every test gets a fresh copy.
// Document/window listeners of earlier copies stay attached, so each copy's
// active view is ended after the test (a stale listener then finds no view).
const loaded: Client[] = [];
function loadClient(): Client {
    let client!: Client;
    jest.isolateModules(() => {
        client = require("./client");
    });
    loaded.push(client);
    return client;
}

beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-12-02T10:00:00Z") });
    sendBeacon.mockClear();
    Object.defineProperty(navigator, "sendBeacon", {
        value: sendBeacon,
        configurable: true,
    });
    Object.defineProperty(document, "referrer", {
        value: "https://www.google.com/search?q=secret",
        configurable: true,
    });
    setVisibility("visible");
    setScroll({ y: 0, viewport: 800, page: 800 });
    sendBeacon.mockClear();
    localStorage.clear();
});

afterEach(() => {
    for (const client of loaded.splice(0)) client.endView();
    jest.useRealTimers();
});

describe("isDevHost", () => {
    it.each([
        ["localhost", "3000", true],
        ["127.0.0.1", "", true],
        ["192.168.1.5", "", true],
        ["10.0.0.2", "", true],
        ["printer.local", "", true],
        ["staging.dev.example.com", "", true],
        ["blog.example.com", "8080", true],
        ["blog.howlingmoon.dev", "", false],
        ["blog.example.com", "", false],
    ])("%s:%s -> %s", (hostname, port, expected) => {
        expect(loadClient().isDevHost(hostname, port)).toBe(expected);
    });
});

describe("beginView", () => {
    it("sends the referrer and utm only on the entry view", () => {
        const client = loadClient();
        client.beginView("/post/a", "6421be33f090cf3d296afcab");
        client.beginView("/");

        const [entry, navigation] = tracked();
        expect(entry).toMatchObject({
            path: "/post/a",
            postId: "6421be33f090cf3d296afcab",
            isEntry: true,
            referrer: "https://www.google.com/search?q=secret",
            utm: { source: "news", medium: "email" },
        });
        expect(navigation).toMatchObject({ path: "/", isEntry: false });
        expect(navigation).not.toHaveProperty("referrer");
        expect(navigation).not.toHaveProperty("utm");
        expect(entry.viewId).not.toBe(navigation.viewId);
    });

    it("ignores a repeat call for the view that is already active", () => {
        const client = loadClient();
        client.beginView("/post/a", "6421be33f090cf3d296afcab");
        client.beginView("/post/a", "6421be33f090cf3d296afcab");
        expect(tracked()).toHaveLength(1);
    });

    it("truncates an over-long referrer and utm value so the server accepts the view", () => {
        Object.defineProperty(document, "referrer", {
            value: `https://x.com/${"a".repeat(2000)}`,
            configurable: true,
        });
        window.history.replaceState({}, "", `/?utm_campaign=${"c".repeat(500)}`);

        loadClient().beginView("/");
        const [view] = tracked();
        expect(view.referrer).toHaveLength(512);
        expect(view.utm.campaign).toHaveLength(128);
    });

    it("removes the visitor id the old tracker stored", () => {
        localStorage.setItem("howling_visitor_id", "legacy-1");
        loadClient().beginView("/");
        expect(localStorage.getItem("howling_visitor_id")).toBeNull();
    });
});

describe("engagement", () => {
    it("sends visible time and deepest scroll when the page is hidden", () => {
        const client = loadClient();
        client.beginView("/post/a", "6421be33f090cf3d296afcab");
        const [{ viewId }] = tracked();

        setScroll({ y: 1500, viewport: 1000, page: 4000 });
        jest.advanceTimersByTime(30_000);
        setVisibility("hidden");

        expect(engagement()).toEqual([
            { viewId, engagedMs: 30_000, maxScroll: 63 },
        ]);
    });

    it("does not count time while the tab is hidden and resumes when visible", () => {
        const client = loadClient();
        client.beginView("/post/a", "6421be33f090cf3d296afcab");

        jest.advanceTimersByTime(10_000);
        setVisibility("hidden");
        jest.advanceTimersByTime(60_000);
        setVisibility("visible");
        jest.advanceTimersByTime(5_000);
        setVisibility("hidden");

        expect(engagement().map((beacon) => beacon.engagedMs)).toEqual([
            10_000, 15_000,
        ]);
    });

    it("never lowers the recorded scroll depth", () => {
        const client = loadClient();
        client.beginView("/post/a", "6421be33f090cf3d296afcab");
        setScroll({ y: 3000, viewport: 1000, page: 4000 });
        setScroll({ y: 0, viewport: 1000, page: 4000 });
        jest.advanceTimersByTime(1_000);
        setVisibility("hidden");

        expect(engagement()[0].maxScroll).toBe(100);
    });

    it("counts a post that fits on screen as fully scrolled after the initial sample", () => {
        const client = loadClient();
        client.beginView("/post/a", "6421be33f090cf3d296afcab");
        jest.advanceTimersByTime(2_000);
        client.endView();

        expect(engagement()[0]).toMatchObject({ engagedMs: 2_000, maxScroll: 100 });
    });

    it("sends the previous view's engagement when a new view begins, without sampling the new page", () => {
        const client = loadClient();
        client.beginView("/post/a", "6421be33f090cf3d296afcab");
        const [{ viewId }] = tracked();
        setScroll({ y: 500, viewport: 1000, page: 4000 });
        jest.advanceTimersByTime(20_000);

        // The next page is already in the DOM and is short: that must not be
        // attributed to the previous view.
        setScroll({ y: 0, viewport: 1000, page: 1000 });
        sendBeacon.mockClear();
        client.beginView("/");

        expect(engagement()).toEqual([
            { viewId, engagedMs: 20_000, maxScroll: 100 },
        ]);
    });

    it("sends nothing for a view with no measured time or scroll, and nothing twice", () => {
        const client = loadClient();
        setVisibility("hidden");
        client.beginView("/post/a", "6421be33f090cf3d296afcab");
        client.endView();
        expect(engagement()).toEqual([]);

        client.beginView("/post/b", "6421be33f090cf3d296afcab");
        jest.advanceTimersByTime(5_000);
        setVisibility("visible");
        jest.advanceTimersByTime(3_000);
        setVisibility("hidden");
        setVisibility("hidden");
        expect(engagement()).toHaveLength(1);
    });
});
