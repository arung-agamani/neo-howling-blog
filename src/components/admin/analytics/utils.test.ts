/** @jest-environment node */
import {
    formatDay,
    formatDuration,
    formatPercent,
    parsePeriod,
    percentChange,
} from "./utils";

describe("formatDuration", () => {
    it("shows seconds, minutes and hours, and a dash when nothing was measured", () => {
        expect(formatDuration(null)).toBe("—");
        expect(formatDuration(45_000)).toBe("45s");
        expect(formatDuration(125_000)).toBe("2m 05s");
        expect(formatDuration(3_780_000)).toBe("1h 03m");
    });
});

describe("percentChange", () => {
    it("is null, not infinite, when the previous period had nothing", () => {
        expect(percentChange(10, 0)).toBeNull();
        expect(percentChange(10, null)).toBeNull();
        expect(percentChange(10, undefined)).toBeNull();
    });

    it("is relative to the previous period, negative on a drop", () => {
        expect(percentChange(150, 100)).toBe(0.5);
        expect(percentChange(50, 100)).toBe(-0.5);
        expect(percentChange(0, 100)).toBe(-1);
    });
});

describe("formatPercent", () => {
    it("rounds, and shows a dash for no data (0% is a real value)", () => {
        expect(formatPercent(null)).toBe("—");
        expect(formatPercent(0)).toBe("0%");
        expect(formatPercent(0.666)).toBe("67%");
    });
});

describe("parsePeriod", () => {
    it("accepts known periods and falls back to 30d", () => {
        expect(parsePeriod("7d")).toBe("7d");
        expect(parsePeriod("all")).toBe("all");
        expect(parsePeriod("bogus")).toBe("30d");
        expect(parsePeriod(undefined)).toBe("30d");
    });
});

describe("formatDay", () => {
    it("formats the calendar day as given, regardless of the machine's zone", () => {
        expect(formatDay("2026-01-01", false)).toBe("Jan 1");
        expect(formatDay("2026-12-31", true)).toBe("Dec 31, 2026");
    });
});
