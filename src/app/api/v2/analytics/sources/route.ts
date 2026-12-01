import { NextRequest } from "next/server";
import { handleReport } from "@/lib/analytics/reportRoute";
import { sourcesReport } from "@/lib/analytics/reports";

export const dynamic = "force-dynamic";

/**
 * GET /api/v2/analytics/sources?period=
 *
 * Channels, referrer domains, UTM campaigns and entry pages (entry views
 * only), plus views by country (all views).
 */
export function GET(req: NextRequest) {
    return handleReport(req, sourcesReport);
}
