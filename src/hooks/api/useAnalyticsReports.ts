import { useQuery } from "@tanstack/react-query";
import adminApi from "@/lib/ky/client";
import type { Period } from "@/lib/analytics/period";
import type {
    EngagementReport,
    OverviewReport,
    PostDetailReport,
    PostsReport,
    SourcesReport,
} from "@/lib/analytics/types";

// Reports live under /api/v2/analytics (admin/editor session or API key).
const analyticsApi = adminApi.extend({ prefixUrl: "/api/v2/analytics" });

interface ReportMap {
    overview: OverviewReport;
    posts: PostsReport;
    sources: SourcesReport;
    engagement: EngagementReport;
}

export const analyticsKeys = {
    all: ["analytics-v2"] as const,
    report: (path: string, period: Period) =>
        [...analyticsKeys.all, path, period] as const,
};

const REPORT_QUERY_OPTIONS = {
    // Keep the previous period on screen while the next one loads.
    placeholderData: <T>(previous: T | undefined) => previous,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
} as const;

/** One of the period reports: overview, posts, sources or engagement. */
export function useAnalyticsReport<K extends keyof ReportMap>(
    name: K,
    period: Period,
) {
    return useQuery({
        queryKey: analyticsKeys.report(name, period),
        queryFn: () =>
            analyticsApi
                .get(name, { searchParams: { period } })
                .json<ReportMap[K]>(),
        ...REPORT_QUERY_OPTIONS,
    });
}

/** Detail report for a single post. */
export function usePostAnalytics(postId: string, period: Period) {
    return useQuery({
        queryKey: analyticsKeys.report(`posts/${postId}`, period),
        queryFn: () =>
            analyticsApi
                .get(`posts/${postId}`, { searchParams: { period } })
                .json<PostDetailReport>(),
        retry: false,
        ...REPORT_QUERY_OPTIONS,
    });
}
