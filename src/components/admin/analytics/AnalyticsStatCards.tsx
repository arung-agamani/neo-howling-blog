import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Eye, FileText, Repeat, Users } from "lucide-react";
import type { AnalyticsStats } from "@/hooks/api/useAnalytics";
import { formatNumber } from "./utils";

interface AnalyticsStatCardsProps {
    stats?: AnalyticsStats;
    isLoading: boolean;
}

export default function AnalyticsStatCards({
    stats,
    isLoading,
}: AnalyticsStatCardsProps) {
    const topPage = stats?.topPages[0];
    const viewsPerVisitor =
        stats && stats.uniqueVisitors > 0
            ? (stats.totalViews / stats.uniqueVisitors).toFixed(1)
            : "—";

    const cards = [
        {
            label: "Page views",
            value: formatNumber(stats?.totalViews ?? 0),
            icon: Eye,
            tone: "bg-blue-100 text-blue-600",
        },
        {
            label: "Unique visitors",
            value: formatNumber(stats?.uniqueVisitors ?? 0),
            icon: Users,
            tone: "bg-green-100 text-green-600",
        },
        {
            label: "Views per visitor",
            value: viewsPerVisitor,
            icon: Repeat,
            tone: "bg-yellow-100 text-yellow-600",
        },
        {
            label: "Top page",
            value: topPage ? topPage.path : "—",
            hint: topPage ? `${formatNumber(topPage.views)} views` : undefined,
            icon: FileText,
            tone: "bg-purple-100 text-purple-600",
        },
    ];

    return (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {cards.map(({ label, value, hint, icon: Icon, tone }) => (
                <Card key={label}>
                    <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                            <div className={`rounded-lg p-2 ${tone}`}>
                                <Icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-medium">{label}</p>
                                {isLoading ? (
                                    <Skeleton className="mt-1 h-7 w-16" />
                                ) : (
                                    <p
                                        className="truncate text-2xl font-bold tabular-nums"
                                        title={value}
                                    >
                                        {value}
                                    </p>
                                )}
                                {hint && !isLoading && (
                                    <p className="text-xs text-muted-foreground">
                                        {hint}
                                    </p>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
