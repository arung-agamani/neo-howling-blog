const warned = new Set<string>();

/** Logs a configuration problem once per server process. */
export function warnOnce(key: string, message: string) {
    if (warned.has(key)) return;
    warned.add(key);
    console.warn(`[Analytics] ${message}`);
}

/**
 * IANA time zone used to decide which calendar day a view belongs to.
 * Read from ANALYTICS_TZ; defaults to UTC, and falls back to UTC (with a
 * warning) when the configured name is not a valid zone.
 */
export function analyticsTimeZone(): string {
    const configured = process.env.ANALYTICS_TZ?.trim();
    if (!configured) return "UTC";

    try {
        new Intl.DateTimeFormat("en-CA", { timeZone: configured });
        return configured;
    } catch {
        warnOnce(
            "timezone",
            `ANALYTICS_TZ "${configured}" is not a valid IANA time zone; using UTC.`,
        );
        return "UTC";
    }
}

/** Calendar day ("YYYY-MM-DD") of `date` in the analytics time zone. */
export function analyticsDay(
    date: Date,
    timeZone: string = analyticsTimeZone(),
): string {
    // The en-CA locale formats dates as YYYY-MM-DD.
    return new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(date);
}
