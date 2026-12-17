import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { BadRequest, InternalServerError, NotFound } from "@/app/api/responses";
import { withAccess } from "@/lib/v2auth";
import { PERIODS, ResolvedPeriod } from "./period";
import { resolveReportPeriod } from "./reports";

const periodSchema = z.enum(PERIODS).default("30d");

/**
 * Shared shell of every report endpoint: admin/editor session or an API key
 * with the `analytics:read` permission, then `?period=` parsing. `build`
 * returns the JSON body, or null for 404.
 */
export function handleReport(
    req: NextRequest,
    build: (period: ResolvedPeriod) => Promise<unknown>,
) {
    return withAccess(
        { roles: ["admin", "editor"], permission: "analytics:read" },
        async (request: NextRequest) => {
            const period = periodSchema.safeParse(
                request.nextUrl.searchParams.get("period") ?? undefined,
            );
            if (!period.success) {
                return BadRequest({
                    message: `period must be one of: ${PERIODS.join(", ")}`,
                });
            }

            try {
                const body = await build(await resolveReportPeriod(period.data));
                if (body === null) return NotFound();
                return NextResponse.json(body, {
                    headers: { "Cache-Control": "no-store" },
                });
            } catch (error) {
                console.error("[Analytics] report failed", error);
                return InternalServerError({
                    message: "Could not build the report",
                });
            }
        },
    )(req, undefined);
}
