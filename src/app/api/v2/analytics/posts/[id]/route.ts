import { NextRequest } from "next/server";
import { BadRequest } from "@/app/api/responses";
import { handleReport } from "@/lib/analytics/reportRoute";
import { postDetailReport } from "@/lib/analytics/reports";

export const dynamic = "force-dynamic";

/**
 * GET /api/v2/analytics/posts/[id]?period=
 *
 * Daily series, sources, countries and engagement for one post. 404 when the
 * post does not exist and has no recorded views.
 */
export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> },
) {
    const { id } = await params;
    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
        return BadRequest({ message: "Invalid post id" });
    }
    return handleReport(req, (period) => postDetailReport(period, id));
}
