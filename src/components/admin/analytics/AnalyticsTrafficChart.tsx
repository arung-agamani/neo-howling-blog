"use client";

import React from "react";
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber, type TrafficPoint } from "./utils";

interface AnalyticsTrafficChartProps {
    data: TrafficPoint[];
    isLoading: boolean;
    height?: number;
}

export default function AnalyticsTrafficChart({
    data,
    isLoading,
    height = 260,
}: AnalyticsTrafficChartProps) {
    if (isLoading) {
        return <Skeleton style={{ height }} className="w-full" />;
    }

    if (data.length === 0) {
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
            <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                    <linearGradient id="trafficFill" x1="0" y1="0" x2="0" y2="1">
                        <stop
                            offset="5%"
                            stopColor="hsl(var(--primary))"
                            stopOpacity={0.35}
                        />
                        <stop
                            offset="95%"
                            stopColor="hsl(var(--primary))"
                            stopOpacity={0}
                        />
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
                    formatter={(value) => [
                        Number(value).toLocaleString("en-US"),
                        "Views",
                    ]}
                    contentStyle={{
                        background: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 6,
                        fontSize: 12,
                    }}
                />
                <Area
                    type="monotone"
                    dataKey="views"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    fill="url(#trafficFill)"
                />
            </AreaChart>
        </ResponsiveContainer>
    );
}
