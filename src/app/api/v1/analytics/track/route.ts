import { NextRequest } from "next/server";
import { isSameOrigin, ownHostsFor } from "@/lib/analytics/guard";
import { legacyTrackSchema, readJsonBody } from "@/lib/analytics/payload";
import { recordPageView } from "@/lib/analytics/recordPageView";

/**
 * Legacy page view endpoint, kept so tabs and cached pages that still run the
 * old tracker keep working. New code uses POST /api/v2/analytics/track.
 *
 * Accepts the old body ({ path, referrer?, visitorId? }) but only uses
 * `path`: the old tracker repeated the original referrer on every navigation
 * and sent a random browser-side visitor id, so both are ignored (the visitor
 * id is derived on the server). Rows written here have no `isEntry`, so
 * source reports skip them. Same-origin only; the CORS wildcard is gone.
 *
 * Remove once the v1 tracker is no longer served (V2_ANALYTICS_PLAN.md §5).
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
        const input = await readJsonBody(req, legacyTrackSchema);
        if (input) await recordPageView(req, { path: input.path }, ownHosts);
    } catch (error) {
        console.error("[Analytics] Legacy track endpoint error:", error);
    }
    return new Response(null, { status: 204 });
}
