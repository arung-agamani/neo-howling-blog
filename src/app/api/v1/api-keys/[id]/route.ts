import {
    InternalServerError,
    Unauthorized,
    BadRequest,
    NotFound,
} from "@/app/api/responses";
import { validateScopesForRole } from "@/lib/apiKeys/permissions";
import { validateExpiry } from "@/lib/apiKeys/expiry";
import {
    API_KEY_SELECT,
    API_KEY_SELECT_WITH_OWNER,
    getKeyManager,
} from "@/lib/apiKeys/management";
import prisma from "@/utils/prisma";
import { NextRequest, NextResponse } from "next/server";

// GET /api/v1/api-keys/[id] - Get API key details including usage logs
export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> },
) {
    const manager = await getKeyManager(req);
    if (!manager) return Unauthorized();

    const { id } = await params;

    try {
        const apiKey = await prisma.apiKeys.findFirst({
            where: manager.isAdmin ? { id } : { id, userId: manager.userId },
            select: manager.isAdmin ? API_KEY_SELECT_WITH_OWNER : API_KEY_SELECT,
        });

        if (!apiKey) {
            return NotFound({
                success: false,
                message: "API key not found or you do not own it",
            });
        }

        // Logs are newest first and paged by cursor: skip-based paging and
        // exact counts get slow as the log grows.
        const searchParams = req.nextUrl.searchParams;
        const limit = Math.min(
            100,
            Math.max(1, parseInt(searchParams.get("limit") || "20", 10)),
        );
        const cursor = searchParams.get("cursor");
        if (cursor && !/^[a-f0-9]{24}$/i.test(cursor)) {
            return BadRequest({ success: false, message: "Invalid cursor" });
        }

        const rows = await prisma.apiKeyUsageLogs.findMany({
            where: { apiKeyId: id },
            orderBy: [{ timestamp: "desc" }, { id: "desc" }],
            take: limit + 1,
            ...(cursor && { cursor: { id: cursor }, skip: 1 }),
            select: {
                id: true,
                endpoint: true,
                method: true,
                statusCode: true,
                ipAddress: true,
                userAgent: true,
                timestamp: true,
            },
        });
        const hasMore = rows.length > limit;
        const usageLogs = hasMore ? rows.slice(0, limit) : rows;

        return NextResponse.json({
            success: true,
            data: {
                ...apiKey,
                usageLogs,
            },
            pagination: {
                limit,
                hasMore,
                nextCursor: hasMore ? usageLogs[usageLogs.length - 1].id : null,
            },
        });
    } catch (error) {
        console.error("Failed to fetch API key details:", error);
        return InternalServerError();
    }
}

// PATCH /api/v1/api-keys/[id] - Update name, description, scopes or expiry (owner only)
export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> },
) {
    const manager = await getKeyManager(req);
    if (!manager) return Unauthorized();

    const { id } = await params;

    try {
        // Verify ownership
        const existing = await prisma.apiKeys.findFirst({
            where: { id, userId: manager.userId },
        });

        if (!existing) {
            return NotFound({
                success: false,
                message: "API key not found or you do not own it",
            });
        }

        if (!existing.isActive) {
            return BadRequest({
                success: false,
                message: "Revoked keys cannot be edited",
            });
        }

        // Expiry is final: renewing means creating a new key.
        if (existing.expiresAt && existing.expiresAt <= new Date()) {
            return BadRequest({
                success: false,
                message: "Expired keys cannot be edited; create a new key",
            });
        }

        const body = await req.json();
        const updateData: Record<string, unknown> = {};

        if (body.scopes !== undefined) {
            if (
                !Array.isArray(body.scopes) ||
                body.scopes.length === 0 ||
                !body.scopes.every((scope: unknown) => typeof scope === "string")
            ) {
                return BadRequest({
                    success: false,
                    message: "At least one scope is required",
                });
            }
            const scopeCheck = validateScopesForRole(body.scopes, manager.role);
            if (!scopeCheck.ok) {
                return BadRequest({ success: false, message: scopeCheck.error });
            }
            updateData.scopes = body.scopes;
        }

        if (body.expiresAt !== undefined) {
            if (body.expiresAt !== null && typeof body.expiresAt !== "string") {
                return BadRequest({
                    success: false,
                    message: "expiresAt must be an ISO date or null",
                });
            }
            const expiry = validateExpiry(
                body.expiresAt === null ? null : new Date(body.expiresAt),
                manager.role,
            );
            if (!expiry.ok) {
                return BadRequest({ success: false, message: expiry.error });
            }
            updateData.expiresAt = expiry.expiresAt;
        }

        if (typeof body.name === "string" && body.name.trim().length > 0) {
            if (body.name.length > 64) {
                return BadRequest({
                    success: false,
                    message: "Name must be 64 characters or less",
                });
            }
            updateData.name = body.name.trim();
        }

        if (body.description !== undefined) {
            if (
                body.description !== null &&
                typeof body.description === "string" &&
                body.description.length > 256
            ) {
                return BadRequest({
                    success: false,
                    message: "Description must be 256 characters or less",
                });
            }
            updateData.description =
                body.description === null
                    ? null
                    : typeof body.description === "string"
                      ? body.description.trim()
                      : undefined;
        }

        if (Object.keys(updateData).length === 0) {
            return BadRequest({
                success: false,
                message:
                    "No valid fields to update. Allowed: name, description, scopes, expiresAt",
            });
        }

        const updated = await prisma.apiKeys.update({
            where: { id },
            data: updateData,
            select: API_KEY_SELECT,
        });

        return NextResponse.json({
            success: true,
            message: "API key updated successfully",
            data: updated,
        });
    } catch (error) {
        console.error("Failed to update API key:", error);
        return InternalServerError();
    }
}
