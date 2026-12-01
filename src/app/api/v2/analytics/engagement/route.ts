import { after, NextRequest } from "next/server";
import prisma from "@/utils/prisma";
import { isSameOrigin, ownHostsFor } from "@/lib/analytics/guard";
import { engagementSchema, readJsonBody } from "@/lib/analytics/payload";
import { handleReport } from "@/lib/analytics/reportRoute";
import { engagementReport } from "@/lib/analytics/reports";

export const dynamic = "force-dynamic";

/**
 * GET /api/v2/analytics/engagement?period=
 *
 * Read rate, average engaged time and scroll / time distributions across post
 * views. Admin or editor session, or an API key with `analytics:read`.
 */
export function GET(req: NextRequest) {
    return handleReport(req, engagementReport);
}

/**
 * POST /api/v2/analytics/engagement
 *
 * Beacon sent when a page is hidden. Stores the visible time and the deepest
 * scroll on the row created by /track, matched by `viewId`. The client sends
 * cumulative values, so the last beacon wins. An unknown `viewId` (for
 * example a skipped owner view) matches nothing and is ignored.
 *
 * Body: { viewId, engagedMs, maxScroll }; values are clamped
 * (engagedMs to one hour, maxScroll to 0-100).
 */
export async function POST(req: NextRequest) {
    const ownHosts = ownHostsFor(
        req.headers.get("host"),
        process.env.SITE_URL,
    );
    if (!isSameOrigin(req.headers, ownHosts)) {
        return new Response(null, { status: 403 });
    }

    try {
        const input = await readJsonBody(req, engagementSchema);
        if (input) {
            after(async () => {
                try {
                    await prisma.pageView.updateMany({
                        where: { viewId: input.viewId },
                        data: {
                            engagedMs: input.engagedMs,
                            maxScroll: input.maxScroll,
                        },
                    });
                } catch (error) {
                    console.error("[Analytics] Failed to store engagement:", error);
                }
            });
        }
    } catch (error) {
        console.error("[Analytics] Engagement endpoint error:", error);
    }
    return new Response(null, { status: 204 });
}
