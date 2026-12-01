/** A view counts as "read" when both thresholds are met. Change freely: nothing is stored. */
export const READ_MIN_SCROLL = 75;
export const READ_MIN_ENGAGED_MS = 20_000;

/** Reads a number from an aggregation result, including Extended JSON wrappers. */
export function num(value: unknown): number {
    if (typeof value === "number") return value;
    if (value && typeof value === "object") {
        const wrapped = value as Record<string, string | undefined>;
        const raw =
            wrapped.$numberLong ?? wrapped.$numberInt ?? wrapped.$numberDouble;
        if (raw !== undefined) return Number(raw);
    }
    return 0;
}

/** Reads an ObjectId from an aggregation result (plain string or `{ $oid }`). */
export function unwrapId(value: unknown): string | null {
    if (typeof value === "string") return value;
    if (value && typeof value === "object" && "$oid" in value) {
        const wrapped = value as { $oid: unknown };
        return String(wrapped.$oid);
    }
    return null;
}

export interface RawTotals {
    views?: unknown;
    measured?: unknown;
    engagedMs?: unknown;
    reads?: unknown;
}

export interface Totals {
    views: number;
    /** Distinct (visitor, day) pairs; see "Daily visitors" in the plan. */
    visitors: number;
    /** Views that sent an engagement beacon. */
    measured: number;
    reads: number;
    /** Over measured views; null when there are none. */
    avgEngagedMs: number | null;
    /** reads / measured; null when there are no measured views. */
    readRate: number | null;
}

export function shapeTotals(row: RawTotals | undefined, visitors: number): Totals {
    const views = num(row?.views);
    const measured = num(row?.measured);
    const reads = num(row?.reads);
    const engagedTotal = num(row?.engagedMs);
    return {
        views,
        visitors,
        measured,
        reads,
        avgEngagedMs: measured > 0 ? Math.round(engagedTotal / measured) : null,
        readRate: measured > 0 ? reads / measured : null,
    };
}

export interface SeriesPoint {
    day: string;
    views: number;
    visitors: number;
}

/** Zero-filled daily series: one point per day, in order. */
export function buildSeries(
    days: string[],
    dailyViews: { _id?: unknown; views?: unknown }[],
    dailyVisitors: { _id?: unknown; visitors?: unknown }[],
): SeriesPoint[] {
    const views = new Map(dailyViews.map((row) => [String(row._id), num(row.views)]));
    const visitors = new Map(
        dailyVisitors.map((row) => [String(row._id), num(row.visitors)]),
    );
    return days.map((day) => ({
        day,
        views: views.get(day) ?? 0,
        visitors: visitors.get(day) ?? 0,
    }));
}

/** Shrinks a series to at most `buckets` points by summing neighbours. */
export function binTrend(values: number[], buckets: number): number[] {
    if (values.length <= buckets) return values;
    const binned = new Array<number>(buckets).fill(0);
    values.forEach((value, index) => {
        binned[Math.floor((index * buckets) / values.length)] += value;
    });
    return binned;
}

/**
 * Maps `$bucket` output (keyed by each bucket's lower bound) onto fixed
 * labels, zero-filling empty buckets. Rows in the "other" bucket are dropped.
 */
export function fillBuckets(
    rows: { _id?: unknown; views?: unknown }[],
    lowerBounds: number[],
    labels: string[],
): { bucket: string; views: number }[] {
    const counts = new Map(
        rows
            .filter((row) => row._id !== "other")
            .map((row) => [num(row._id), num(row.views)]),
    );
    return lowerBounds.map((bound, index) => ({
        bucket: labels[index],
        views: counts.get(bound) ?? 0,
    }));
}
