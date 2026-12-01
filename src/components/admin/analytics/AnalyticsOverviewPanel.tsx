"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAnalyticsReport } from "@/hooks/api/useAnalyticsReports";
import type { Period } from "@/lib/analytics/period";
import AnalyticsConfigBanner from "./AnalyticsConfigBanner";
import AnalyticsStatCards from "./AnalyticsStatCards";
import AnalyticsTrafficChart from "./AnalyticsTrafficChart";
import EngagementDistributions from "./EngagementDistributions";
import TopPagesList from "./TopPagesList";
import { formatNumber } from "./utils";

export default function AnalyticsOverviewPanel({ period }: { period: Period }) {
    const overview = useAnalyticsReport("overview", period);
    const engagement = useAnalyticsReport("engagement", period);

    if (overview.error && !overview.data) {
        return (
            <p className="text-sm text-red-600">
                {overview.error.message ?? "Failed to load analytics"}
            </p>
        );
    }

    const report = overview.data;
    const measured = engagement.data;
    return (
        <div className="space-y-6">
            <AnalyticsConfigBanner config={report?.config} />
            <AnalyticsStatCards
                totals={report?.totals}
                previous={report?.previous}
                isLoading={overview.isLoading}
            />
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Traffic</CardTitle>
                </CardHeader>
                <CardContent>
                    <AnalyticsTrafficChart
                        series={report?.series ?? []}
                        isLoading={overview.isLoading}
                    />
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Top pages</CardTitle>
                </CardHeader>
                <CardContent>
                    <TopPagesList
                        pages={report?.topPages ?? []}
                        period={period}
                        isLoading={overview.isLoading}
                    />
                </CardContent>
            </Card>
            {measured && (
                <>
                    <p className="text-sm text-muted-foreground">
                        Engagement covers {formatNumber(measured.measured)} of{" "}
                        {formatNumber(measured.views)} post views; the rest sent no
                        engagement data and are not counted as bounces.
                    </p>
                    <EngagementDistributions
                        scroll={measured.scroll}
                        engagedTime={measured.engagedTime}
                    />
                </>
            )}
        </div>
    );
}
