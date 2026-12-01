import type { AnalyticsPeriod, AnalyticsStats } from "@/hooks/api/useAnalytics";

export const PERIOD_OPTIONS: { value: AnalyticsPeriod; label: string }[] = [
    { value: "today", label: "Today" },
    { value: "7d", label: "Last 7 days" },
    { value: "30d", label: "Last 30 days" },
    { value: "90d", label: "Last 90 days" },
    { value: "year", label: "This year" },
    { value: "all", label: "All time" },
];

export function formatNumber(value: number): string {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 10_000) return `${(value / 1_000).toFixed(1)}K`;
    return value.toLocaleString("en-US");
}

export interface TrafficPoint {
    /** UTC day, `YYYY-MM-DD`. */
    date: string;
    /** Axis label for the day. */
    label: string;
    views: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
// Guards against a runaway loop if the server ever sends a bogus range;
// 5000 days covers over a decade of "all time".
const MAX_POINTS = 5000;

const toDay = (value: Date) => value.toISOString().slice(0, 10);

/**
 * The stats endpoint only returns days that have views, which makes a chart
 * skip quiet days and draw misleading slopes. Fill the gaps with zeros across
 * the requested range. "All time" has no real start, so it begins at the first
 * recorded day.
 */
export function buildTrafficSeries(
    viewsByDay: AnalyticsStats["viewsByDay"],
    range: { start: string; end: string },
    period: AnalyticsPeriod,
): TrafficPoint[] {
    if (viewsByDay.length === 0) return [];

    const counts = new Map(viewsByDay.map((day) => [day.date, day.views]));
    const firstRecorded = viewsByDay[0].date;
    const startDay =
        period === "all" ? firstRecorded : toDay(new Date(range.start));
    const endDay = toDay(new Date(range.end));

    // Never drop recorded days that fall outside the nominal range (the server
    // buckets by UTC day but computes the range in its local time zone).
    const first = startDay < firstRecorded ? startDay : firstRecorded;
    const last = viewsByDay[viewsByDay.length - 1].date;
    const lastDay = endDay > last ? endDay : last;

    const days: string[] = [];
    for (
        let time = Date.parse(`${first}T00:00:00Z`);
        toDay(new Date(time)) <= lastDay && days.length < MAX_POINTS;
        time += DAY_MS
    ) {
        days.push(toDay(new Date(time)));
    }

    const spansYears = days[0].slice(0, 4) !== days[days.length - 1].slice(0, 4);
    return days.map((date) => ({
        date,
        label: new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: spansYears ? "2-digit" : undefined,
            timeZone: "UTC",
        }),
        views: counts.get(date) ?? 0,
    }));
}
