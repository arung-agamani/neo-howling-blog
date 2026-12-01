"use client";

import React, { useState } from "react";
import AnalyticsOverviewPanel from "@/components/admin/analytics/AnalyticsOverviewPanel";
import AnalyticsPeriodSelector from "@/components/admin/analytics/AnalyticsPeriodSelector";
import AnalyticsPostsPanel from "@/components/admin/analytics/AnalyticsPostsPanel";
import AnalyticsSourcesPanel from "@/components/admin/analytics/AnalyticsSourcesPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Period } from "@/lib/analytics/period";

export default function AnalyticsPage() {
    const [period, setPeriod] = useState<Period>("30d");

    return (
        <div className="flex-1 space-y-6 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold">Analytics</h1>
                    <p className="text-muted-foreground">
                        Traffic, post performance, sources and reader engagement
                    </p>
                </div>
                <AnalyticsPeriodSelector value={period} onChange={setPeriod} />
            </div>

            {/* Inactive tabs unmount, so each report loads only when opened. */}
            <Tabs defaultValue="overview" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="posts">Posts</TabsTrigger>
                    <TabsTrigger value="sources">Sources &amp; audience</TabsTrigger>
                </TabsList>
                <TabsContent value="overview">
                    <AnalyticsOverviewPanel period={period} />
                </TabsContent>
                <TabsContent value="posts">
                    <AnalyticsPostsPanel period={period} />
                </TabsContent>
                <TabsContent value="sources">
                    <AnalyticsSourcesPanel period={period} />
                </TabsContent>
            </Tabs>
        </div>
    );
}
