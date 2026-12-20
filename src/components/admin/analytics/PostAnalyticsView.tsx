"use client";

import React, { useState } from "react";
import Link from "next/link";
import { publicPostPath } from "@/lib/diary";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { HTTPError } from "ky";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { usePostAnalytics } from "@/hooks/api/useAnalyticsReports";
import type { Period } from "@/lib/analytics/period";
import AnalyticsPeriodSelector from "./AnalyticsPeriodSelector";
import AnalyticsStatCards from "./AnalyticsStatCards";
import AnalyticsTrafficChart from "./AnalyticsTrafficChart";
import BreakdownCard from "./BreakdownCard";
import EngagementDistributions from "./EngagementDistributions";
import { ANALYTICS_PAGE, formatDate, formatNumber } from "./utils";

interface PostAnalyticsViewProps {
    postId: string;
    initialPeriod: Period;
}

export default function PostAnalyticsView({
    postId,
    initialPeriod,
}: PostAnalyticsViewProps) {
    const [period, setPeriod] = useState<Period>(initialPeriod);
    const { data, isLoading, isFetching, error } = usePostAnalytics(postId, period);

    const notFound = error instanceof HTTPError && error.response.status === 404;

    return (
        <div className="flex-1 space-y-6 p-6">
            <Link
                href={ANALYTICS_PAGE}
                className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
                <ArrowLeft className="h-4 w-4" /> All analytics
            </Link>

            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                    {data ? (
                        <>
                            <h1 className="text-3xl font-bold">{data.post.title}</h1>
                            <p className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground">
                                {data.post.deleted ? (
                                    <Badge variant="outline">Deleted post</Badge>
                                ) : (
                                    <>
                                        <span>Published {formatDate(data.post.publishedAt)}</span>
                                        <Link
                                            href={publicPostPath({ id: data.post.postId, link: data.post.link, tags: data.post.tags })}
                                            target="_blank"
                                            className="inline-flex items-center gap-1 hover:text-foreground"
                                        >
                                            View post <ExternalLink className="h-3 w-3" />
                                        </Link>
                                    </>
                                )}
                                <span>{formatNumber(data.lifetimeViews)} views since publish</span>
                            </p>
                        </>
                    ) : (
                        <h1 className="text-3xl font-bold">Post analytics</h1>
                    )}
                </div>
                <AnalyticsPeriodSelector value={period} onChange={setPeriod} />
            </div>

            {notFound && (
                <p className="text-sm text-muted-foreground">
                    No analytics for this post: it has no recorded views.
                </p>
            )}
            {error && !notFound && !data && (
                <p className="text-sm text-red-600">{error.message}</p>
            )}
            {isLoading && <Skeleton className="h-96 w-full" />}

            {data && (
                <div className={isFetching ? "space-y-6 opacity-70" : "space-y-6"}>
                    <AnalyticsStatCards
                        totals={data.totals}
                        previous={data.previous}
                        isLoading={false}
                    />
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Traffic</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <AnalyticsTrafficChart series={data.series} isLoading={false} />
                        </CardContent>
                    </Card>
                    <EngagementDistributions
                        scroll={data.scroll}
                        engagedTime={data.engagedTime}
                    />
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                        <BreakdownCard
                            title="Channels"
                            emptyText="No visits with source data yet"
                            items={data.channels.map((row) => ({
                                label: row.channel,
                                value: row.entries,
                            }))}
                        />
                        <BreakdownCard
                            title="Referrers"
                            emptyText="No visits with source data yet"
                            items={data.domains.map((row) => ({
                                label: row.domain,
                                value: row.entries,
                            }))}
                        />
                        <BreakdownCard
                            title="Countries"
                            items={data.countries.map((row) => ({
                                label: row.country,
                                value: row.views,
                            }))}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
