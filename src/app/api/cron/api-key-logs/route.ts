import { NextRequest, NextResponse } from "next/server";
import { Unauthorized } from "@/app/api/responses";
import { API_KEY_LOG_RETENTION_DAYS } from "@/constants";
import prisma from "@/utils/prisma";

export const dynamic = "force-dynamic";

// GET /api/cron/api-key-logs - Daily purge of old API key usage logs.
// Vercel Cron sends `Authorization: Bearer $CRON_SECRET`.
export async function GET(req: NextRequest) {
    const secret = process.env.CRON_SECRET;
    if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
        return Unauthorized();
    }

    const cutoff = new Date(
        Date.now() - API_KEY_LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000,
    );
    const { count } = await prisma.apiKeyUsageLogs.deleteMany({
        where: { timestamp: { lt: cutoff } },
    });
    return NextResponse.json({ success: true, deleted: count });
}
