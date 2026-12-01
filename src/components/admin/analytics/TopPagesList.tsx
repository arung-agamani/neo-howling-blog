import React from "react";
import type { Period } from "@/lib/analytics/period";
import type { TopPage } from "@/lib/analytics/types";
import { BreakdownList } from "./BreakdownCard";
import { postAnalyticsHref } from "./utils";

interface TopPagesListProps {
    pages: TopPage[];
    period: Period;
    isLoading?: boolean;
    limit?: number;
}

/** Most viewed pages; posts open their analytics detail. */
export default function TopPagesList({
    pages,
    period,
    isLoading,
    limit = 10,
}: TopPagesListProps) {
    const items = pages.slice(0, limit).map((page) => ({
        label: page.title,
        value: page.views,
        href: page.postId ? postAnalyticsHref(page.postId, period) : undefined,
        hint: page.kind === "post" && page.deleted ? "Deleted post" : undefined,
    }));
    return (
        <BreakdownList
            items={items}
            isLoading={isLoading}
            emptyText="No page views yet"
        />
    );
}
