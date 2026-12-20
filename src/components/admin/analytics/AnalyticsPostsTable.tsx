"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import type { Period } from "@/lib/analytics/period";
import type { PostRow } from "@/lib/analytics/types";
import { cn } from "@/utils";
import Sparkline from "./Sparkline";
import {
    formatDate,
    formatDuration,
    formatNumber,
    formatPercent,
    postAnalyticsHref,
} from "./utils";

type SortKey = "views" | "visitors" | "avgEngagedMs" | "readRate" | "lifetimeViews";

const COLUMNS: { key: SortKey; label: string }[] = [
    { key: "views", label: "Views" },
    { key: "visitors", label: "Daily visitors" },
    { key: "avgEngagedMs", label: "Avg. time" },
    { key: "readRate", label: "Read rate" },
    { key: "lifetimeViews", label: "Since publish" },
];

interface AnalyticsPostsTableProps {
    posts: PostRow[];
    period: Period;
}

export default function AnalyticsPostsTable({ posts, period }: AnalyticsPostsTableProps) {
    const [sortKey, setSortKey] = useState<SortKey>("views");

    // Rows with nothing measured (null) always sort last.
    const sorted = useMemo(
        () =>
            [...posts].sort(
                (a, b) =>
                    (b[sortKey] ?? Number.NEGATIVE_INFINITY) -
                    (a[sortKey] ?? Number.NEGATIVE_INFINITY),
            ),
        [posts, sortKey],
    );

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Post</TableHead>
                    {COLUMNS.map(({ key, label }) => (
                        <TableHead key={key} className="text-right">
                            <button
                                type="button"
                                onClick={() => setSortKey(key)}
                                className={cn(
                                    "inline-flex items-center gap-1 hover:text-foreground",
                                    sortKey === key && "text-foreground",
                                )}
                                aria-label={`Sort by ${label}`}
                            >
                                {label}
                                {sortKey === key && <ArrowDown className="h-3 w-3" />}
                            </button>
                        </TableHead>
                    ))}
                    <TableHead>Trend</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {sorted.map((post) => (
                    <TableRow key={post.postId ?? post.title}>
                        <TableCell className="max-w-xs">
                            {post.postId ? (
                                <Link
                                    href={postAnalyticsHref(post.postId, period)}
                                    className="block truncate font-medium hover:underline"
                                    title={post.title}
                                >
                                    {post.title}
                                </Link>
                            ) : (
                                <span className="font-medium">{post.title}</span>
                            )}
                            <p className="text-xs text-muted-foreground">
                                {post.deleted ? (
                                    <Badge variant="outline">Deleted</Badge>
                                ) : (
                                    formatDate(post.publishedAt)
                                )}
                            </p>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                            {formatNumber(post.views)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                            {formatNumber(post.visitors)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                            {formatDuration(post.avgEngagedMs)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                            {formatPercent(post.readRate)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                            {formatNumber(post.lifetimeViews)}
                        </TableCell>
                        <TableCell>
                            <Sparkline values={post.trend} />
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}
