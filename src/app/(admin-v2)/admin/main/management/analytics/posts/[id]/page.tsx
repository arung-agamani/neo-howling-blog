import PostAnalyticsView from "@/components/admin/analytics/PostAnalyticsView";
import { parsePeriod } from "@/components/admin/analytics/utils";

export default async function PostAnalyticsPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ period?: string }>;
}) {
    const { id } = await params;
    const { period } = await searchParams;
    return <PostAnalyticsView postId={id} initialPeriod={parsePeriod(period)} />;
}
