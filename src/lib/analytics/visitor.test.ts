/** @jest-environment node */
import { analyticsDay, analyticsTimeZone } from "./config";
import { visitorHash } from "./visitor";

const base = {
    ip: "203.0.113.7",
    userAgent: "Mozilla/5.0 Test",
    day: "2026-12-02",
    secret: "test-secret",
};

describe("visitorHash", () => {
    it("returns null without a secret instead of using a default salt", () => {
        expect(visitorHash({ ...base, secret: undefined })).toBeNull();
        expect(visitorHash({ ...base, secret: "" })).toBeNull();
    });

    it("is stable within a day and never contains the raw ip", () => {
        const first = visitorHash(base);
        expect(visitorHash(base)).toBe(first);
        expect(first).toMatch(/^[0-9a-f]{32}$/);
        expect(first).not.toContain("203");
    });

    it("changes with the day, the secret, the ip and the user agent", () => {
        const reference = visitorHash(base);
        expect(visitorHash({ ...base, day: "2026-12-03" })).not.toBe(reference);
        expect(visitorHash({ ...base, secret: "other" })).not.toBe(reference);
        expect(visitorHash({ ...base, ip: "203.0.113.8" })).not.toBe(reference);
        expect(visitorHash({ ...base, userAgent: "Other" })).not.toBe(reference);
    });
});

describe("analyticsDay", () => {
    const lateEvening = new Date("2026-03-01T23:30:00.000Z");

    it("buckets by calendar day in the given time zone", () => {
        expect(analyticsDay(lateEvening, "UTC")).toBe("2026-03-01");
        expect(analyticsDay(lateEvening, "Asia/Singapore")).toBe("2026-03-02");
    });
});

describe("analyticsTimeZone", () => {
    const original = process.env.ANALYTICS_TZ;
    afterEach(() => {
        if (original === undefined) delete process.env.ANALYTICS_TZ;
        else process.env.ANALYTICS_TZ = original;
    });

    it("defaults to UTC, reads ANALYTICS_TZ and falls back on an invalid zone", () => {
        delete process.env.ANALYTICS_TZ;
        expect(analyticsTimeZone()).toBe("UTC");

        process.env.ANALYTICS_TZ = "Asia/Singapore";
        expect(analyticsTimeZone()).toBe("Asia/Singapore");

        const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
        process.env.ANALYTICS_TZ = "Not/AZone";
        expect(analyticsTimeZone()).toBe("UTC");
        warn.mockRestore();
    });
});
