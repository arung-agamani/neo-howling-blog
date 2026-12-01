"use client";

import React, { useMemo } from "react";
import {
    Area,
    CartesianGrid,
    ComposedChart,
    Legend,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import type { SeriesPoint } from "@/lib/analytics/shape";
import { formatDay, formatNumber } from "./utils";

interface AnalyticsTrafficChartProps {
    /** Zero-filled daily series from the server (already in the analytics time zone). */
    series: SeriesPoint[];
    isLoading: boolean;
    height?: number;
}

export default function AnalyticsTrafficChart({
    series,
    isLoading,
    height = 260,
}: AnalyticsTrafficChartProps) {
    const spansYears =
        series.length > 0 &&
        series[0].day.slice(0, 4) !== series[series.length - 1].day.slice(0, 4);
    const data = useMemo(
        () => series.map((point) => ({ ...point, label: formatDay(point.day, spansYears) })),
        [series, spansYears],
    );

    if (isLoading) {
        return <Skeleton style={{ height }} className="w-full" />;
    }

    if (!series.some((point) => point.views > 0)) {
        return (
            <div
                style={{ height }}
                className="flex items-center justify-center text-sm text-muted-foreground"
            >
                No traffic recorded for this period
            </div>
        );
    }

    return (
        <ResponsiveContainer width="100%" height={height}>
            <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                    <linearGradient id="trafficFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                </defs>
                <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    vertical={false}
                />
                <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    minTickGap={24}
                />
                <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    width={40}
                    tickFormatter={(value: number) => formatNumber(value)}
                />
                <Tooltip
                    labelFormatter={(_label, payload) =>
                        payload?.[0] ? formatDay(payload[0].payload.day, true) : ""
                    }
                    formatter={(value) => Number(value).toLocaleString("en-US")}
                    contentStyle={{
                        background: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 6,
                        fontSize: 12,
                    }}
                />
                <Legend verticalAlign="top" height={28} iconType="plainline" />
                <Area
                    type="monotone"
                    dataKey="views"
                    name="Views"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    fill="url(#trafficFill)"
                />
                <Line
                    type="monotone"
                    dataKey="visitors"
                    name="Daily visitors"
                    stroke="hsl(var(--muted-foreground))"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                    dot={false}
                />
            </ComposedChart>
        </ResponsiveContainer>
    );
}
