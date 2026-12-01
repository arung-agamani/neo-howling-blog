import React from "react";
import type { Bucket } from "@/lib/analytics/types";
import BreakdownCard from "./BreakdownCard";

interface EngagementDistributionsProps {
    scroll: Bucket[];
    engagedTime: Bucket[];
}

/** How far readers scrolled and how long they stayed (measured post views only). */
export default function EngagementDistributions({
    scroll,
    engagedTime,
}: EngagementDistributionsProps) {
    const empty = "No engagement data yet";
    const toItems = (buckets: Bucket[]) =>
        buckets.map((row) => ({ label: row.bucket, value: row.views }));
    return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <BreakdownCard
                title="Scroll depth"
                emptyText={empty}
                items={scroll.some((b) => b.views > 0) ? toItems(scroll) : []}
            />
            <BreakdownCard
                title="Time on page"
                emptyText={empty}
                items={engagedTime.some((b) => b.views > 0) ? toItems(engagedTime) : []}
            />
        </div>
    );
}
