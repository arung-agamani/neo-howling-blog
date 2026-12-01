"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { useAnalyticsReport } from "@/hooks/api/useAnalyticsReports";
import type { Period } from "@/lib/analytics/period";
import AnalyticsConfigBanner from "./AnalyticsConfigBanner";
import AnalyticsPeriodSelector from "./AnalyticsPeriodSelector";
import AnalyticsStatCards from "./AnalyticsStatCards";
import AnalyticsTrafficChart from "./AnalyticsTrafficChart";
import TopPagesList from "./TopPagesList";
import { ANALYTICS_PAGE } from "./utils";

const TOP_PAGES_SHOWN = 5;

export default function DashboardAnalyticsWidget() {
    const [period, setPeriod] = useState<Period>("30d");
    const { data, isLoading, isFetching, error } = useAnalyticsReport(
        "overview",
        period,
    );

    return (
        <Card>
            <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
                <div className="space-y-1.5">
                    <CardTitle>Site Traffic</CardTitle>
                    <CardDescription>
                        Page views and visitors on the public site.{" "}
                        <Link
                            href={ANALYTICS_PAGE}
                            className="underline underline-offset-2 hover:text-foreground"
                        >
                            Full analytics
                        </Link>
                    </CardDescription>
                </div>
                <AnalyticsPeriodSelector value={period} onChange={setPeriod} />
            </CardHeader>
            <CardContent className="space-y-6">
                {error && !data ? (
                    <p className="text-sm text-red-600">
                        {error.message ?? "Failed to load analytics"}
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
                        <AnalyticsConfigBanner config={data?.config} />
                        <AnalyticsStatCards
                            totals={data?.totals}
                            previous={data?.previous}
                            isLoading={isLoading}
                        />
                        <AnalyticsTrafficChart
                            series={data?.series ?? []}
                            isLoading={isLoading}
                            height={220}
                        />
                        <div>
                            <h3 className="mb-3 text-sm font-medium">Top pages</h3>
                            <TopPagesList
                                pages={data?.topPages ?? []}
                                period={period}
                                isLoading={isLoading}
                                limit={TOP_PAGES_SHOWN}
                            />
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
