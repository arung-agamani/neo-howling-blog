"use client";

import React, { useMemo, useState } from "react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { useAnalytics, type AnalyticsPeriod } from "@/hooks/api/useAnalytics";
import AnalyticsPeriodSelector from "./AnalyticsPeriodSelector";
import AnalyticsStatCards from "./AnalyticsStatCards";
import AnalyticsTrafficChart from "./AnalyticsTrafficChart";
import { buildTrafficSeries, formatNumber } from "./utils";

const TOP_PAGES_SHOWN = 5;

export default function DashboardAnalyticsWidget() {
    const [period, setPeriod] = useState<AnalyticsPeriod>("30d");
    const { data, isLoading, isFetching, error } = useAnalytics(period);

    const series = useMemo(
        () =>
            data
                ? buildTrafficSeries(
                      data.stats.viewsByDay,
                      data.dateRange,
                      data.period as AnalyticsPeriod,
                  )
                : [],
        [data],
    );

    const topPages = data?.stats.topPages.slice(0, TOP_PAGES_SHOWN) ?? [];
    const maxViews = topPages[0]?.views || 1;

    return (
        <Card>
            <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
                <div className="space-y-1.5">
                    <CardTitle>Site Traffic</CardTitle>
                    <CardDescription>
                        Page views and visitors on the public site
                    </CardDescription>
                </div>
                <AnalyticsPeriodSelector value={period} onChange={setPeriod} />
            </CardHeader>
            <CardContent className="space-y-6">
                {error && !data ? (
                    <p className="text-sm text-red-600">
                        {error instanceof Error
                            ? error.message
                            : "Failed to load analytics"}
                    </p>
                ) : (
                    <div
                        className={
                            isFetching && !isLoading
                                ? "space-y-6 opacity-70 transition-opacity"
                                : "space-y-6"
                        }
                        aria-busy={isFetching}
                    >
                        <AnalyticsStatCards
                            stats={data?.stats}
                            isLoading={isLoading}
                        />
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                            <div className="lg:col-span-2">
                                <AnalyticsTrafficChart
                                    data={series}
                                    isLoading={isLoading}
                                />
                            </div>
                            <div>
                                <h3 className="mb-3 text-sm font-medium">
                                    Top pages
                                </h3>
                                {topPages.length === 0 && !isLoading ? (
                                    <p className="text-sm text-muted-foreground">
                                        No page views yet
                                    </p>
                                ) : (
                                    <ul className="space-y-3">
                                        {topPages.map((page) => (
                                            <li key={page.path}>
                                                <div className="flex items-center justify-between gap-2 text-sm">
                                                    <span
                                                        className="truncate"
                                                        title={page.path}
                                                    >
                                                        {page.path}
                                                    </span>
                                                    <span className="tabular-nums text-muted-foreground">
                                                        {formatNumber(
                                                            page.views,
                                                        )}
                                                    </span>
                                                </div>
                                                <div className="mt-1 h-1.5 rounded-full bg-muted">
                                                    <div
                                                        className="h-1.5 rounded-full bg-primary"
                                                        style={{
                                                            width: `${(page.views / maxViews) * 100}%`,
                                                        }}
                                                    />
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
