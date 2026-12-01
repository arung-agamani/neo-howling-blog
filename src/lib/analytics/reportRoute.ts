import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { BadRequest, InternalServerError, NotFound, Unauthorized } from "@/app/api/responses";
import { authorizeV2, logV2Usage } from "@/lib/v2auth";
import { PERIODS, ResolvedPeriod } from "./period";
import { resolveReportPeriod } from "./reports";

const periodSchema = z.enum(PERIODS).default("30d");

/**
 * Shared shell of every report endpoint: admin/editor session or an API key
 * with the `analytics:read` scope, then `?period=` parsing. `build` returns
 * the JSON body, or null for 404.
 */
export async function handleReport(
    req: NextRequest,
    build: (period: ResolvedPeriod) => Promise<unknown>,
) {
    const auth = await authorizeV2(req, {
        roles: ["admin", "editor"],
        scope: "analytics:read",
    });
    if (!auth.authenticated) {
        await logV2Usage(req, auth, 401);
        return Unauthorized({ message: auth.error || "Unauthorized" });
    }

    const period = periodSchema.safeParse(
        req.nextUrl.searchParams.get("period") ?? undefined,
    );
    if (!period.success) {
        await logV2Usage(req, auth, 400);
        return BadRequest({ message: `period must be one of: ${PERIODS.join(", ")}` });
    }

    try {
        const body = await build(await resolveReportPeriod(period.data));
        if (body === null) {
            await logV2Usage(req, auth, 404);
            return NotFound();
        }
        await logV2Usage(req, auth, 200);
        return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        console.error("[Analytics] report failed", error);
        await logV2Usage(req, auth, 500);
        return InternalServerError({ message: "Could not build the report" });
    }
}
