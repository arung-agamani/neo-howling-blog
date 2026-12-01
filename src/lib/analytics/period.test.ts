import { addDays, resolvePeriod } from "./period";

const NOW = new Date("2026-12-02T10:00:00Z");
const utc = (period: Parameters<typeof resolvePeriod>[0], firstDay?: string) =>
    resolvePeriod(period, { now: NOW, timeZone: "UTC", firstDay });

describe("addDays", () => {
    it("crosses month, year and leap-day boundaries", () => {
        expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
        expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
        expect(addDays("2024-03-01", -1)).toBe("2024-02-29");
    });
});

describe("resolvePeriod", () => {
    it("7d is the last 7 calendar days including today, with an equal previous period", () => {
        const { current, previous } = utc("7d");
        expect(current.days[0]).toBe("2026-11-26");
        expect(current.days.at(-1)).toBe("2026-12-02");
        expect(current.days).toHaveLength(7);
        expect(previous?.days[0]).toBe("2026-11-19");
        expect(previous?.days.at(-1)).toBe("2026-11-25");
        expect(previous?.end.getTime()).toBe(current.start.getTime());
    });

    it("today compares with yesterday", () => {
        const { current, previous } = utc("today");
        expect(current.days).toEqual(["2026-12-02"]);
        expect(previous?.days).toEqual(["2026-12-01"]);
    });

    it("decides 'today' in the analytics zone, not in UTC", () => {
        // 20:00 UTC is already the next day in Singapore (UTC+8).
        const { current } = resolvePeriod("today", {
            now: new Date("2026-12-02T20:00:00Z"),
            timeZone: "Asia/Singapore",
        });
        expect(current.days).toEqual(["2026-12-03"]);
        expect(current.start.toISOString()).toBe("2026-12-02T16:00:00.000Z");
        expect(current.end.toISOString()).toBe("2026-12-03T16:00:00.000Z");
    });

    it("a day with a daylight-saving change is 23 hours long", () => {
        // US clocks jump forward on 2026-03-08.
        const { current } = resolvePeriod("today", {
            now: new Date("2026-03-08T18:00:00Z"),
            timeZone: "America/New_York",
        });
        expect(current.days).toEqual(["2026-03-08"]);
        expect(current.start.toISOString()).toBe("2026-03-08T05:00:00.000Z");
        expect(current.end.toISOString()).toBe("2026-03-09T04:00:00.000Z");
    });

    it("year runs from 1 January and compares the same span of the previous year", () => {
        const { current, previous } = resolvePeriod("year", {
            now: new Date("2026-03-10T12:00:00Z"),
            timeZone: "UTC",
        });
        expect(current.days[0]).toBe("2026-01-01");
        expect(current.days).toHaveLength(69);
        expect(previous?.days[0]).toBe("2025-01-01");
        expect(previous?.days.at(-1)).toBe("2025-03-10");
    });

    it("all starts at the first recorded day and has no comparison", () => {
        const { current, previous } = utc("all", "2025-06-15");
        expect(current.days[0]).toBe("2025-06-15");
        expect(previous).toBeNull();
    });

    it("all falls back to today when there are no views", () => {
        expect(utc("all").current.days).toEqual(["2026-12-02"]);
    });
});
