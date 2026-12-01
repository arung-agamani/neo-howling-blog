import React from "react";
import { BookOpen, Clock, Eye, Info, Users, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Totals } from "@/lib/analytics/shape";
import { cn } from "@/utils";
import {
    formatDuration,
    formatNumber,
    formatPercent,
    percentChange,
} from "./utils";

interface AnalyticsStatCardsProps {
    totals?: Totals;
    /** Equal previous period; omitted or null when there is none (all time). */
    previous?: Totals | null;
    isLoading: boolean;
}

interface Delta {
    text: string;
    positive: boolean;
}

function relativeDelta(current: number, previous?: number | null): Delta | null {
    const change = percentChange(current, previous);
    if (change === null) return null;
    const percent = Math.round(change * 100);
    return { text: `${percent > 0 ? "+" : ""}${percent}%`, positive: percent >= 0 };
}

function pointDelta(current: number | null, previous?: number | null): Delta | null {
    if (current === null || previous === null || previous === undefined) return null;
    const points = Math.round((current - previous) * 100);
    return { text: `${points > 0 ? "+" : ""}${points} pts`, positive: points >= 0 };
}

interface CardSpec {
    label: string;
    value: string;
    hint?: string;
    info?: string;
    delta: Delta | null;
    icon: LucideIcon;
    tone: string;
}

export default function AnalyticsStatCards({
    totals,
    previous,
    isLoading,
}: AnalyticsStatCardsProps) {
    const cards: CardSpec[] = [
        {
            label: "Page views",
            value: formatNumber(totals?.views ?? 0),
            delta: totals ? relativeDelta(totals.views, previous?.views) : null,
            icon: Eye,
            tone: "bg-blue-100 text-blue-600",
        },
        {
            label: "Daily visitors",
            value: formatNumber(totals?.visitors ?? 0),
            info: "People are counted once per day, so someone who returns on another day counts again.",
            delta: totals ? relativeDelta(totals.visitors, previous?.visitors) : null,
            icon: Users,
            tone: "bg-green-100 text-green-600",
        },
        {
            label: "Avg. time on post",
            value: formatDuration(totals?.avgEngagedMs ?? null),
            hint: totals && totals.measured > 0 ? `over ${formatNumber(totals.measured)} measured views` : undefined,
            delta:
                totals?.avgEngagedMs != null
                    ? relativeDelta(totals.avgEngagedMs, previous?.avgEngagedMs)
                    : null,
            icon: Clock,
            tone: "bg-yellow-100 text-yellow-600",
        },
        {
            label: "Read rate",
            value: formatPercent(totals?.readRate ?? null),
            info: "Share of measured views that scrolled at least 75% of the page and stayed 20 seconds or more. Views with no engagement data are left out.",
            delta: totals ? pointDelta(totals.readRate, previous?.readRate) : null,
            icon: BookOpen,
            tone: "bg-purple-100 text-purple-600",
        },
    ];

    return (
        <TooltipProvider delayDuration={150}>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {cards.map(({ label, value, hint, info, delta, icon: Icon, tone }) => (
                    <Card key={label}>
                        <CardContent className="p-4">
                            <div className="flex items-center space-x-2">
                                <div className={cn("rounded-lg p-2", tone)}>
                                    <Icon className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                    <p className="flex items-center gap-1 text-sm font-medium">
                                        {label}
                                        {info && (
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <button
                                                        type="button"
                                                        aria-label={`About ${label}`}
                                                    >
                                                        <Info className="h-3 w-3 text-muted-foreground" />
                                                    </button>
                                                </TooltipTrigger>
                                                <TooltipContent className="max-w-xs">
                                                    {info}
                                                </TooltipContent>
                                            </Tooltip>
                                        )}
                                    </p>
                                    {isLoading ? (
                                        <Skeleton className="mt-1 h-7 w-16" />
                                    ) : (
                                        <p className="flex items-baseline gap-2">
                                            <span className="truncate text-2xl font-bold tabular-nums">
                                                {value}
                                            </span>
                                            {delta && (
                                                <span
                                                    className={cn(
                                                        "text-xs font-medium",
                                                        delta.positive
                                                            ? "text-green-600"
                                                            : "text-red-600",
                                                    )}
                                                    title="Compared with the previous equal period"
                                                >
                                                    {delta.text}
                                                </span>
                                            )}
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
        </TooltipProvider>
    );
}
