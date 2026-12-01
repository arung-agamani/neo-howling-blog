import { NextRequest } from "next/server";
import { handleReport } from "@/lib/analytics/reportRoute";
import { overviewReport } from "@/lib/analytics/reports";

export const dynamic = "force-dynamic";

/**
 * GET /api/v2/analytics/overview?period=today|7d|30d|90d|year|all
 *
 * Totals, previous-period totals, a zero-filled daily series in ANALYTICS_TZ,
 * top pages and a `config` block of environment warnings.
 */
export function GET(req: NextRequest) {
    return handleReport(req, overviewReport);
}
