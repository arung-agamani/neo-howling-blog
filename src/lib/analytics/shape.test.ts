import { binTrend, buildSeries, fillBuckets, num, shapeTotals, unwrapId } from "./shape";

describe("num / unwrapId", () => {
    it("reads Extended JSON numbers and ObjectIds", () => {
        expect(num(5)).toBe(5);
        expect(num({ $numberLong: "5000000000" })).toBe(5_000_000_000);
        expect(num({ $numberInt: "7" })).toBe(7);
        expect(num(undefined)).toBe(0);
        expect(unwrapId({ $oid: "6421be33f090cf3d296afcab" })).toBe("6421be33f090cf3d296afcab");
        expect(unwrapId("/some/path")).toBe("/some/path");
        expect(unwrapId(null)).toBeNull();
    });
});

describe("shapeTotals", () => {
    it("averages engagement and read rate over views that sent a beacon only", () => {
        const totals = shapeTotals(
            { views: 10, measured: 4, engagedMs: 100_000, reads: 1 },
            7,
        );
        expect(totals).toMatchObject({
            views: 10,
            visitors: 7,
            avgEngagedMs: 25_000,
            readRate: 0.25,
        });
    });

    it("has null averages, not zero, when nothing was measured", () => {
        const totals = shapeTotals({ views: 3 }, 2);
        expect(totals.avgEngagedMs).toBeNull();
        expect(totals.readRate).toBeNull();
    });

    it("handles an empty period", () => {
        expect(shapeTotals(undefined, 0)).toMatchObject({ views: 0, visitors: 0 });
    });
});

describe("buildSeries", () => {
    it("zero-fills missing days and ignores days outside the range", () => {
        const series = buildSeries(
            ["2026-12-01", "2026-12-02", "2026-12-03"],
            [
                { _id: "2026-12-01", views: 4 },
                { _id: "2026-12-03", views: { $numberLong: "2" } },
                { _id: "2026-11-01", views: 99 },
            ],
            [{ _id: "2026-12-03", visitors: 1 }],
        );
        expect(series).toEqual([
            { day: "2026-12-01", views: 4, visitors: 0 },
            { day: "2026-12-02", views: 0, visitors: 0 },
            { day: "2026-12-03", views: 2, visitors: 1 },
        ]);
    });
});

describe("binTrend", () => {
    it("keeps short series and sums long ones without losing views", () => {
        expect(binTrend([1, 2, 3], 30)).toEqual([1, 2, 3]);
        const long = Array.from({ length: 90 }, (_, index) => index);
        const binned = binTrend(long, 30);
        expect(binned).toHaveLength(30);
        expect(binned.reduce((a, b) => a + b, 0)).toBe(long.reduce((a, b) => a + b, 0));
        expect(binned[0]).toBe(0 + 1 + 2);
    });
});

describe("fillBuckets", () => {
    it("zero-fills empty buckets and drops the 'other' bucket", () => {
        const filled = fillBuckets(
            [
                { _id: 0, views: 2 },
                { _id: 75, views: { $numberLong: "5" } },
                { _id: "other", views: 9 },
            ],
            [0, 25, 50, 75],
            ["a", "b", "c", "d"],
        );
        expect(filled).toEqual([
            { bucket: "a", views: 2 },
            { bucket: "b", views: 0 },
            { bucket: "c", views: 0 },
            { bucket: "d", views: 5 },
        ]);
    });
});
