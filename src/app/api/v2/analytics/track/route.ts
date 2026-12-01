import { NextRequest } from "next/server";
import { isSameOrigin, ownHostsFor } from "@/lib/analytics/guard";
import { readJsonBody, trackSchema } from "@/lib/analytics/payload";
import { recordPageView } from "@/lib/analytics/recordPageView";

/**
 * POST /api/v2/analytics/track
 *
 * Records one page view. No auth (public visitors call it), same-origin only.
 * Always answers 204 for a same-origin request, even when the body is invalid
 * or the write fails, so tracking can never disturb the page.
 *
 * Body: { viewId, path, postId?, isEntry?, referrer?, utm?: { source, medium, campaign } }
 * `referrer` and `utm` are only stored when `isEntry` is true.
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
        const input = await readJsonBody(req, trackSchema);
        if (input) await recordPageView(req, input, ownHosts);
    } catch (error) {
        console.error("[Analytics] Track endpoint error:", error);
    }
    return new Response(null, { status: 204 });
}
