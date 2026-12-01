import type { Period } from "@/lib/analytics/period";

export const PERIOD_OPTIONS: { value: Period; label: string }[] = [
    { value: "today", label: "Today" },
    { value: "7d", label: "Last 7 days" },
    { value: "30d", label: "Last 30 days" },
    { value: "90d", label: "Last 90 days" },
    { value: "year", label: "This year" },
    { value: "all", label: "All time" },
];

export const ANALYTICS_PAGE = "/admin/main/management/analytics";

export function postAnalyticsHref(postId: string, period: Period): string {
    return `${ANALYTICS_PAGE}/posts/${postId}?period=${period}`;
}

/** Reads a `?period=` value, falling back to the default period. */
export function parsePeriod(value: unknown): Period {
    return PERIOD_OPTIONS.find((option) => option.value === value)?.value ?? "30d";
}

export function formatNumber(value: number): string {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 10_000) return `${(value / 1_000).toFixed(1)}K`;
    return value.toLocaleString("en-US");
}

/** "45s", "2m 05s", "1h 03m"; an em dash when nothing was measured. */
export function formatDuration(ms: number | null): string {
    if (ms === null) return "—";
    const seconds = Math.round(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) {
        return `${minutes}m ${String(seconds % 60).padStart(2, "0")}s`;
    }
    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

export function formatPercent(rate: number | null): string {
    return rate === null ? "—" : `${Math.round(rate * 100)}%`;
}

/** Relative change as a fraction; null when there is nothing to compare with. */
export function percentChange(
    current: number,
    previous: number | null | undefined,
): number | null {
    return previous ? (current - previous) / previous : null;
}

/** "Dec 2", or "Dec 2, 2026" with the year. */
export function formatDay(day: string, withYear: boolean): string {
    return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: withYear ? "numeric" : undefined,
        timeZone: "UTC",
    });
}

export function formatDate(iso: string | null): string {
    return iso
        ? new Date(iso).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
          })
        : "—";
}
