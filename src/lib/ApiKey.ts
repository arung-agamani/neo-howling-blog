import crypto from "crypto";
import prisma from "@/utils/prisma";
import type { TUserRoles } from "@/types";

const API_KEY_PREFIX = "nhb_";
const API_KEY_BYTE_LENGTH = 32; // 256 bits of randomness

/**
 * Generate a new API key string.
 * Format: nhb_<base64url random bytes>
 * The full key is only returned once at creation time.
 */
export function generateApiKey(): string {
    const randomBytes = crypto.randomBytes(API_KEY_BYTE_LENGTH);
    const encoded = randomBytes.toString("base64url").replace(/[=]+$/, ""); // strip padding
    return `${API_KEY_PREFIX}${encoded}`;
}

/**
 * Hash an API key for secure storage using SHA-256.
 */
export function hashApiKey(key: string): string {
    return crypto.createHash("sha256").update(key).digest("hex");
}

/**
 * Extract the display prefix from an API key (first 12 chars for identification).
 * e.g., "nhb_aBcDeFgH..." -> "nhb_aBcDeFgH"
 */
export function getKeyPrefix(key: string): string {
    return key.substring(0, 12);
}

/**
 * Validate API key format.
 */
export function isValidApiKeyFormat(key: string): boolean {
    return key.startsWith(API_KEY_PREFIX) && key.length >= 20;
}

export interface ApiKeyValidationResult {
    valid: boolean;
    userId?: string;
    apiKeyId?: string;
    /** Granted scopes, read in the same query as the key itself. */
    scopes?: string[];
    /** Set when the key exists, even if rejected, so attempts can be logged. */
    rejectedKeyId?: string;
    /** The owner's current role, so demotions apply immediately. */
    role?: TUserRoles;
    error?: string;
}

/**
 * Validate an API key against the database in a single query.
 * Returns the owner, the key's scopes and the owner's current role.
 */
export async function validateApiKey(
    key: string,
): Promise<ApiKeyValidationResult> {
    if (!isValidApiKeyFormat(key)) {
        return { valid: false, error: "Invalid API key format" };
    }

    const keyHash = hashApiKey(key);

    const apiKey = await prisma.apiKeys.findUnique({
        where: { keyHash },
        select: {
            id: true,
            userId: true,
            scopes: true,
            isActive: true,
            revokedAt: true,
            expiresAt: true,
            user: { select: { role: true } },
        },
    });

    if (!apiKey) {
        return { valid: false, error: "API key not found" };
    }

    if (!apiKey.isActive || apiKey.revokedAt) {
        return {
            valid: false,
            error: "API key has been revoked",
            rejectedKeyId: apiKey.id,
        };
    }

    if (apiKey.expiresAt && apiKey.expiresAt < new Date()) {
        return {
            valid: false,
            error: "API key has expired",
            rejectedKeyId: apiKey.id,
        };
    }

    return {
        valid: true,
        userId: apiKey.userId,
        apiKeyId: apiKey.id,
        scopes: apiKey.scopes,
        role: apiKey.user.role as TUserRoles,
    };
}

/**
 * Bump `lastUsedAt` and `usageCount`. Callers schedule this after the
 * response (`after()`), so it never delays a request.
 */
export async function recordApiKeyUse(apiKeyId: string): Promise<void> {
    try {
        await prisma.apiKeys.update({
            where: { id: apiKeyId },
            data: { lastUsedAt: new Date(), usageCount: { increment: 1 } },
        });
    } catch (err) {
        console.error("Failed to update API key usage:", err);
    }
}

/**
 * Log API key usage for tracking purposes.
 */
export async function logApiKeyUsage(params: {
    apiKeyId: string;
    endpoint: string;
    method: string;
    statusCode: number;
    ipAddress?: string | null;
    userAgent?: string | null;
}): Promise<void> {
    try {
        await prisma.apiKeyUsageLogs.create({
            data: {
                apiKeyId: params.apiKeyId,
                endpoint: params.endpoint,
                method: params.method,
                statusCode: params.statusCode,
                ipAddress: params.ipAddress || undefined,
                userAgent: params.userAgent || undefined,
            },
        });
    } catch (err) {
        console.error("Failed to log API key usage:", err);
    }
}
