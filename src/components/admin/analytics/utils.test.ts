/** @jest-environment node */
import { buildTrafficSeries } from "./utils";

const range = (start: string, end: string) => ({
    start: `${start}T00:00:00.000Z`,
    end: `${end}T23:59:59.999Z`,
});

describe("buildTrafficSeries", () => {
    it("returns nothing when there are no views", () => {
        expect(buildTrafficSeries([], range("2026-01-01", "2026-01-07"), "7d"))
            .toEqual([]);
    });

    it("fills quiet days with zero across the requested range", () => {
        const series = buildTrafficSeries(
            [
                { date: "2026-01-02", views: 4 },
                { date: "2026-01-04", views: 1 },
            ],
            range("2026-01-01", "2026-01-05"),
            "7d",
        );

        expect(series.map((p) => [p.date, p.views])).toEqual([
            ["2026-01-01", 0],
            ["2026-01-02", 4],
            ["2026-01-03", 0],
            ["2026-01-04", 1],
            ["2026-01-05", 0],
        ]);
    });

    it("starts all-time at the first recorded day, not the epoch", () => {
        const series = buildTrafficSeries(
            [{ date: "2025-12-30", views: 2 }],
            { start: "1970-01-01T00:00:00.000Z", end: "2026-01-02T23:59:59.999Z" },
            "all",
        );

        expect(series.map((p) => p.date)).toEqual([
            "2025-12-30",
            "2025-12-31",
            "2026-01-01",
            "2026-01-02",
        ]);
    });

    it("keeps recorded days that fall outside the nominal range", () => {
        const series = buildTrafficSeries(
            [{ date: "2026-01-06", views: 3 }],
            range("2026-01-01", "2026-01-05"),
            "7d",
        );

        expect(series[series.length - 1]).toMatchObject({
            date: "2026-01-06",
            views: 3,
        });
    });

    it("adds the year to labels only when the series spans years", () => {
        const sameYear = buildTrafficSeries(
            [{ date: "2026-01-02", views: 1 }],
            range("2026-01-01", "2026-01-02"),
            "7d",
        );
        const crossYear = buildTrafficSeries(
            [{ date: "2025-12-31", views: 1 }],
            range("2025-12-31", "2026-01-01"),
            "7d",
        );

        expect(sameYear[0].label).toBe("Jan 1");
        expect(crossYear[0].label).toBe("Dec 31, 25");
    });
});
