import {
    InternalServerError,
} from "@/app/api/responses";
import { withAccess, type AccessContext } from "@/lib/v2auth";
import { assetService } from "@/services/AssetService";
import { NextRequest, NextResponse } from "next/server";

// GET /api/v1/media/stats - Get media statistics
async function handleGet(
    req: NextRequest,
    _ctx: unknown,
    auth: AccessContext,
) {
    try {
        const searchParams = req.nextUrl.searchParams;
        const uploaderId = searchParams.get("uploaderId");

        // If no uploaderId specified and user is not admin, show only their stats
        const finalUploaderId =
            uploaderId || (auth.role !== "admin" ? auth.userId : undefined);

        const stats = await assetService.getAssetStats(finalUploaderId);

        return NextResponse.json({
            success: true,
            data: stats,
        });
    } catch (error) {
        console.error("Error fetching media statistics:", error);
        return InternalServerError({
            message: error instanceof Error ? error.message : "Failed to fetch statistics",
        });
    }
}

export const GET = withAccess(
    { roles: ["admin", "editor"], permission: "media:read" },
    handleGet,
);
