import { NextRequest } from "next/server";
import { handleReport } from "@/lib/analytics/reportRoute";
import { postsReport } from "@/lib/analytics/reports";

export const dynamic = "force-dynamic";

/**
 * GET /api/v2/analytics/posts?period=
 *
 * One row per post with views in the period (plus lifetime views and a trend),
 * a separate table for pages that are not posts, and performance by tag.
 */
export function GET(req: NextRequest) {
    return handleReport(req, postsReport);
}
