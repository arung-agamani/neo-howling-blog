"use client";

import React from "react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { useAnalyticsReport } from "@/hooks/api/useAnalyticsReports";
import type { Period } from "@/lib/analytics/period";
import AnalyticsPostsTable from "./AnalyticsPostsTable";
import { formatNumber, formatPercent } from "./utils";

export default function AnalyticsPostsPanel({ period }: { period: Period }) {
    const { data, isLoading, error } = useAnalyticsReport("posts", period);

    if (!data && isLoading) return <Skeleton className="h-96 w-full" />;
    if (!data) {
        return (
            <p className="text-sm text-red-600">
                {error?.message ?? "Failed to load post analytics"}
            </p>
        );
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Posts</CardTitle>
                    <CardDescription>
                        Posts with at least one view in the period. Open a post
                        for its sources and engagement.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {data.posts.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            No post was viewed in this period
                        </p>
                    ) : (
                        <AnalyticsPostsTable posts={data.posts} period={period} />
                    )}
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Other pages</CardTitle>
                        <CardDescription>
                            Home, the post list, the gallery and anything else
                            that is not a post
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {data.pages.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No data for this period
                            </p>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Path</TableHead>
                                        <TableHead className="text-right">Views</TableHead>
                                        <TableHead className="text-right">Daily visitors</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {data.pages.map((page) => (
                                        <TableRow key={page.path}>
                                            <TableCell className="max-w-[16rem] truncate" title={page.path}>
                                                {page.path}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {formatNumber(page.views)}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {formatNumber(page.visitors)}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">By tag</CardTitle>
                        <CardDescription>
                            Views of the posts carrying each tag. A post with
                            several tags counts under each.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {data.tags.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No data for this period
                            </p>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Tag</TableHead>
                                        <TableHead className="text-right">Posts</TableHead>
                                        <TableHead className="text-right">Views</TableHead>
                                        <TableHead className="text-right">Read rate</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {data.tags.map((tag) => (
                                        <TableRow key={tag.tag}>
                                            <TableCell>{tag.tag}</TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {formatNumber(tag.posts)}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {formatNumber(tag.views)}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {formatPercent(tag.readRate)}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
