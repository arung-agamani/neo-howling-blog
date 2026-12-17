import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { BadRequest, InternalServerError } from "@/app/api/responses";
import { withAccess } from "@/lib/v2auth";
import { FlattenErrors } from "@/lib/ZodError";
import {
    UPLOAD_CONFIG_FIELDS,
    UpdateUploadConfigInput,
    UploadConfigField,
    UploadProfileId,
    resetUploadConfig,
    resolveUploadConfig,
    updateUploadConfig,
} from "@/services/uploadProfiles";

const roles = ["admin", "editor"] as const;

/**
 * GET / PUT / DELETE handlers for one upload profile's settings.
 * - GET: effective config, per-key source (`db` | `default`), defaults, limits.
 * - PUT: partial update; omitted fields keep their value, `null` clears.
 * - DELETE[?field=folder]: clear overrides so defaults apply again.
 */
export function createUploadConfigHandlers(profile: UploadProfileId) {
    const GET = withAccess(
        { roles: [...roles], permission: "config:read" },
        async () => {
            try {
                return NextResponse.json({
                    success: true,
                    data: await resolveUploadConfig(profile),
                });
            } catch (error) {
                console.error(`Error fetching ${profile} upload config:`, error);
                return InternalServerError({
                    message: "Failed to fetch upload configuration",
                });
            }
        },
    );

    const PUT = withAccess(
        { roles: [...roles], permission: "config:write" },
        async (req: NextRequest) => {
            const body = await req.json().catch(() => null);
            if (!body || typeof body !== "object") {
                return BadRequest({ message: "Invalid request body" });
            }
            try {
                const resolved = await updateUploadConfig(
                    profile,
                    body as UpdateUploadConfigInput,
                );
                return NextResponse.json({
                    success: true,
                    message: "Upload configuration updated",
                    data: resolved,
                });
            } catch (error) {
                if (error instanceof ZodError) {
                    return BadRequest({
                        message: "Invalid upload configuration",
                        errors: FlattenErrors(error),
                    });
                }
                console.error(`Error updating ${profile} upload config:`, error);
                return InternalServerError({
                    message: "Failed to update upload configuration",
                });
            }
        },
    );

    const DELETE = withAccess(
        { roles: [...roles], permission: "config:write" },
        async (req: NextRequest) => {
            const field = req.nextUrl.searchParams.get("field");
            if (
                field !== null &&
                !(UPLOAD_CONFIG_FIELDS as readonly string[]).includes(field)
            ) {
                return BadRequest({
                    message: `Unknown field '${field}'. Valid fields: ${UPLOAD_CONFIG_FIELDS.join(", ")}`,
                });
            }
            try {
                const resolved = await resetUploadConfig(
                    profile,
                    field ? [field as UploadConfigField] : undefined,
                );
                return NextResponse.json({
                    success: true,
                    message: field
                        ? `Reset '${field}' to default`
                        : "Reset upload configuration to defaults",
                    data: resolved,
                });
            } catch (error) {
                console.error(`Error resetting ${profile} upload config:`, error);
                return InternalServerError({
                    message: "Failed to reset upload configuration",
                });
            }
        },
    );

    return { GET, PUT, DELETE };
}
