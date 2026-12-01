import { analyticsDay } from "./config";

export const PERIODS = ["today", "7d", "30d", "90d", "year", "all"] as const;
export type Period = (typeof PERIODS)[number];

/** A run of whole calendar days in the analytics time zone. */
export interface DayRange {
    /** Start of the first day (inclusive). */
    start: Date;
    /** Start of the day after the last one (exclusive). */
    end: Date;
    /** Every calendar day in the range as "YYYY-MM-DD", oldest first. */
    days: string[];
}

export interface ResolvedPeriod {
    period: Period;
    timeZone: string;
    current: DayRange;
    /** Equal-length period before `current`; null for "all". */
    previous: DayRange | null;
}

const SPAN_DAYS: Partial<Record<Period, number>> = {
    today: 1,
    "7d": 7,
    "30d": 30,
    "90d": 90,
};

/** Adds whole calendar days to a "YYYY-MM-DD" day. Pure calendar math, no zone. */
export function addDays(day: string, count: number): string {
    const [year, month, date] = day.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, date + count))
        .toISOString()
        .slice(0, 10);
}

function listDays(startDay: string, endDay: string): string[] {
    const days: string[] = [];
    for (let day = startDay; day <= endDay; day = addDays(day, 1)) {
        days.push(day);
    }
    return days;
}

/** Offset of `timeZone` from UTC at `instant`, in milliseconds. */
function zoneOffsetMs(instant: Date, timeZone: string): number {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    }).formatToParts(instant);
    const part = (type: string) =>
        Number(parts.find((entry) => entry.type === type)?.value);
    const wallClockAsUtc = Date.UTC(
        part("year"),
        part("month") - 1,
        part("day"),
        part("hour"),
        part("minute"),
        part("second"),
    );
    return wallClockAsUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** The instant a calendar day starts in `timeZone`. */
function dayStart(day: string, timeZone: string): Date {
    const [year, month, date] = day.split("-").map(Number);
    const wallClock = Date.UTC(year, month - 1, date);
    // The offset depends on the instant, so refine the guess once; this lands
    // on the right instant on both sides of a daylight-saving change.
    const firstGuess = wallClock - zoneOffsetMs(new Date(wallClock), timeZone);
    return new Date(wallClock - zoneOffsetMs(new Date(firstGuess), timeZone));
}

function toRange(days: string[], timeZone: string): DayRange {
    return {
        start: dayStart(days[0], timeZone),
        end: dayStart(addDays(days[days.length - 1], 1), timeZone),
        days,
    };
}

/**
 * Resolves a period to calendar days in `timeZone`. "7d" is the last 7
 * calendar days including today. `firstDay` (the day of the first recorded
 * view) is only used by "all".
 */
export function resolvePeriod(
    period: Period,
    options: { now: Date; timeZone: string; firstDay?: string },
): ResolvedPeriod {
    const { now, timeZone, firstDay } = options;
    const today = analyticsDay(now, timeZone);
    const span = SPAN_DAYS[period];

    let startDay: string;
    if (span) {
        startDay = addDays(today, 1 - span);
    } else if (period === "year") {
        startDay = `${today.slice(0, 4)}-01-01`;
    } else {
        startDay = firstDay && firstDay < today ? firstDay : today;
    }
    const days = listDays(startDay, today);

    let previousDays: string[] | null = null;
    if (span) {
        previousDays = listDays(addDays(startDay, -span), addDays(startDay, -1));
    } else if (period === "year") {
        // Same number of days of the previous year, from 1 January.
        const previousStart = `${Number(today.slice(0, 4)) - 1}-01-01`;
        previousDays = listDays(
            previousStart,
            addDays(previousStart, days.length - 1),
        );
    }

    return {
        period,
        timeZone,
        current: toRange(days, timeZone),
        previous: previousDays && toRange(previousDays, timeZone),
    };
}
