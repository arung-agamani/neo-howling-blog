interface FormatOptions {
    /** Include the time of day as well as the date. */
    withTime?: boolean;
    /** IANA zone; omitted means the viewer's own zone. */
    timeZone?: string;
}

export function formatPostDate(
    date: Date | string,
    { withTime = false, timeZone }: FormatOptions = {},
): string {
    return new Date(date).toLocaleString("en", {
        dateStyle: "long",
        ...(withTime && { timeStyle: "short" }),
        timeZone,
    });
}
