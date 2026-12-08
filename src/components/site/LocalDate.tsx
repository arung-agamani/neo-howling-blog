"use client";

import { useEffect, useState } from "react";
import { formatPostDate } from "./formatPostDate";

/**
 * A post date shown in the viewer's own time zone. The server cannot know
 * that zone, so it renders UTC and the browser swaps in local time on mount.
 */
export default function LocalDate({
    date,
    withTime = false,
    className,
}: {
    date: Date | string;
    withTime?: boolean;
    className?: string;
}) {
    const iso = new Date(date).toISOString();
    const [text, setText] = useState(() =>
        formatPostDate(iso, { withTime, timeZone: "UTC" }),
    );

    useEffect(() => {
        setText(formatPostDate(iso, { withTime }));
    }, [iso, withTime]);

    return (
        <time dateTime={iso} className={className}>
            {text}
        </time>
    );
}
