import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { NotFound, BadRequest, InternalServerError } from "@/app/api/responses";
import { SHAREX_ASSET_TAG, verifyDeleteToken } from "@/lib/sharex/deleteToken";
import { assetService } from "@/services/AssetService";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BodySchema = z.object({ token: z.string().min(1) });

/**
 * POST /api/v2/sharex/delete/[id] { token }
 *
 * Permanently deletes a ShareX upload (S3 objects and DB row). Authorized by
 * the signed token in the deletion link, not a session. Only assets carrying
 * the ShareX tag can be deleted this way.
 */
export async function POST(
    req: NextRequest,
    props: { params: Promise<{ id: string }> },
) {
    const { id } = await props.params;
    const body = BodySchema.safeParse(await req.json().catch(() => null));
    if (!body.success) return BadRequest({ message: "Token is required" });

    // Same response for a bad token and a missing asset: no id probing.
    if (!verifyDeleteToken(id, body.data.token)) return NotFound();

    try {
        const asset = await assetService.getAssetById(id);
        if (!asset || !asset.tags.includes(SHAREX_ASSET_TAG)) return NotFound();
        await assetService.deleteAsset(id, true);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("ShareX delete failed:", error);
        return InternalServerError({ message: "Could not delete the file" });
    }
}
