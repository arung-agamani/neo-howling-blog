import {
    InternalServerError,
    Unauthorized,
    BadRequest,
} from "@/app/api/responses";
import { generateApiKey, hashApiKey, getKeyPrefix } from "@/lib/ApiKey";
import { validateScopesForRole } from "@/lib/apiKeys/permissions";
import { defaultExpiry, validateExpiry } from "@/lib/apiKeys/expiry";
import {
    API_KEY_SELECT,
    API_KEY_SELECT_WITH_OWNER,
    getKeyManager,
} from "@/lib/apiKeys/management";
import prisma from "@/utils/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const CreateApiKeySchema = z.object({
    name: z
        .string()
        .min(1, "Name is required")
        .max(64, "Name must be 64 characters or less"),
    description: z
        .string()
        .max(256, "Description must be 256 characters or less")
        .optional(),
    scopes: z
        .array(z.string())
        .min(1, "At least one scope is required"),
    expiresAt: z
        .string()
        .datetime()
        .optional()
        .nullable(),
});

// GET /api/v1/api-keys[?all=true] - List the current user's API keys.
// Admins may pass all=true to list every user's keys (with the owner).
export async function GET(req: NextRequest) {
    const manager = await getKeyManager(req);
    if (!manager) return Unauthorized();

    const all = manager.isAdmin && req.nextUrl.searchParams.get("all") === "true";

    try {
        const apiKeys = await prisma.apiKeys.findMany({
            where: all ? {} : { userId: manager.userId },
            select: all ? API_KEY_SELECT_WITH_OWNER : API_KEY_SELECT,
            orderBy: { createdAt: "desc" },
        });

        return NextResponse.json({
            success: true,
            data: apiKeys,
            count: apiKeys.length,
        });
    } catch (error) {
        console.error("Failed to list API keys:", error);
        return InternalServerError();
    }
}

// POST /api/v1/api-keys - Create a new API key
export async function POST(req: NextRequest) {
    const manager = await getKeyManager(req);
    if (!manager) return Unauthorized();

    try {
        const body = await req.json();
        const parseRes = CreateApiKeySchema.safeParse(body);

        if (!parseRes.success) {
            const errors: Record<string, string> = {};
            parseRes.error.issues.forEach((issue) => {
                errors[issue.path.join(".")] = issue.message;
            });
            return BadRequest({
                success: false,
                message: "Validation failed",
                errors,
            });
        }

        const { name, description, scopes, expiresAt } = parseRes.data;

        // Scopes must be known and not exceed the creator's own role
        const scopeCheck = validateScopesForRole(scopes, manager.role);
        if (!scopeCheck.ok) {
            return BadRequest({ success: false, message: scopeCheck.error });
        }

        // Omitted expiry gets the default; "never" and far dates are limited
        const expiry =
            expiresAt === undefined
                ? { ok: true as const, expiresAt: defaultExpiry() }
                : validateExpiry(
                      expiresAt === null ? null : new Date(expiresAt),
                      manager.role,
                  );
        if (!expiry.ok) {
            return BadRequest({ success: false, message: expiry.error });
        }

        // Generate the raw key
        const rawKey = generateApiKey();
        const keyHash = hashApiKey(rawKey);
        const keyPrefix = getKeyPrefix(rawKey);

        // Store in database
        const apiKey = await prisma.apiKeys.create({
            data: {
                name,
                description: description || null,
                keyHash,
                keyPrefix,
                scopes,
                expiresAt: expiry.expiresAt,
                userId: manager.userId,
            },
            select: API_KEY_SELECT,
        });

        // Return the raw key ONLY on creation - it cannot be retrieved again
        return NextResponse.json(
            {
                success: true,
                message:
                    "API key created. Copy the key now — it will not be shown again.",
                data: {
                    ...apiKey,
                    key: rawKey,
                },
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Failed to create API key:", error);
        return InternalServerError();
    }
}

// DELETE /api/v1/api-keys?id=... - Revoke (soft delete) an API key
export async function DELETE(req: NextRequest) {
    const manager = await getKeyManager(req);
    if (!manager) return Unauthorized();

    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
        return BadRequest({ success: false, message: "API key ID is required" });
    }

    try {
        // Owners revoke their own keys; admins may revoke anyone's
        const apiKey = await prisma.apiKeys.findFirst({
            where: manager.isAdmin ? { id } : { id, userId: manager.userId },
        });

        if (!apiKey) {
            return BadRequest({
                success: false,
                message: "API key not found or you do not own it",
            });
        }

        if (!apiKey.isActive) {
            return BadRequest({
                success: false,
                message: "API key is already revoked",
            });
        }

        // Revoke the key
        await prisma.apiKeys.update({
            where: { id },
            data: {
                isActive: false,
                revokedAt: new Date(),
            },
        });

        return NextResponse.json({
            success: true,
            message: "API key revoked successfully",
        });
    } catch (error) {
        console.error("Failed to revoke API key:", error);
        return InternalServerError();
    }
}
