"use client";

import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAnalyticsReport } from "@/hooks/api/useAnalyticsReports";
import type { Period } from "@/lib/analytics/period";
import BreakdownCard from "./BreakdownCard";
import { formatNumber } from "./utils";

const CHANNEL_LABELS: Record<string, string> = {
    direct: "Direct",
    search: "Search",
    social: "Social",
    email: "Email",
    paid: "Paid",
    external: "Other websites",
};

export default function AnalyticsSourcesPanel({ period }: { period: Period }) {
    const { data, isLoading, error } = useAnalyticsReport("sources", period);

    if (!data && isLoading) return <Skeleton className="h-96 w-full" />;
    if (!data) {
        return (
            <p className="text-sm text-red-600">
                {error?.message ?? "Failed to load sources"}
            </p>
        );
    }

    const noEntries = "No visits with source data yet";
    return (
        <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
                {formatNumber(data.entries)} visits with source data. Sources count
                the first page of each visit; countries and devices count every view.
            </p>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <BreakdownCard
                    title="Channels"
                    emptyText={noEntries}
                    items={data.channels.map((row) => ({
                        label: CHANNEL_LABELS[row.channel] ?? row.channel,
                        value: row.entries,
                    }))}
                />
                <BreakdownCard
                    title="Referrers"
                    emptyText={noEntries}
                    items={data.domains.map((row) => ({
                        label: row.domain,
                        value: row.entries,
                    }))}
                />
                <BreakdownCard
                    title="Campaigns (UTM)"
                    emptyText="No tagged campaign links yet"
                    items={data.campaigns.map((row) => ({
                        label: row.campaign,
                        value: row.entries,
                        hint: [row.source, row.medium].filter(Boolean).join(" / ") || undefined,
                    }))}
                />
                <BreakdownCard
                    title="Entry pages"
                    emptyText={noEntries}
                    items={data.entryPages.map((row) => ({
                        label: row.title,
                        value: row.entries,
                        hint: row.kind === "post" && row.deleted ? "Deleted post" : undefined,
                    }))}
                />
                <BreakdownCard
                    title="Countries"
                    items={data.countries.map((row) => ({
                        label: row.country,
                        value: row.views,
                    }))}
                />
                <BreakdownCard
                    title="Devices"
                    items={data.devices.map((row) => ({
                        label: row.device,
                        value: row.views,
                    }))}
                />
                <BreakdownCard
                    title="Browsers"
                    items={data.browsers.map((row) => ({
                        label: row.browser,
                        value: row.views,
                    }))}
                />
                <BreakdownCard
                    title="Operating systems"
                    items={data.operatingSystems.map((row) => ({
                        label: row.os,
                        value: row.views,
                    }))}
                />
            </div>
        </div>
    );
}
