"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardStats } from "@/hooks/api/useDashboardStats";
import { useSnippets } from "@/hooks/api/useSnippets";

function Stat({
    label,
    value,
    loading,
}: {
    label: string;
    value?: number;
    loading: boolean;
}) {
    return (
        <div className="rounded-md border p-3 text-center">
            {loading ? (
                <Skeleton className="mx-auto h-7 w-10" />
            ) : (
                <p className="text-2xl font-semibold">{value ?? "–"}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">{label}</p>
        </div>
    );
}

/** Site-wide counts: posts are not tracked per author, so these are not "yours". */
export function ProfileStats() {
    const stats = useDashboardStats();
    const snippets = useSnippets();
    const total = stats.data?.total;
    const drafts = stats.data?.unpublished;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Site content</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-3">
                <Stat
                    label="Posts"
                    value={total}
                    loading={stats.isLoading}
                />
                <Stat
                    label="Unpublished"
                    value={drafts}
                    loading={stats.isLoading}
                />
                <Stat
                    label="Snippets"
                    value={snippets.data?.length}
                    loading={snippets.isLoading}
                />
            </CardContent>
        </Card>
    );
}
