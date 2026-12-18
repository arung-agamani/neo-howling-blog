import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import type { TUserRoles } from "@/types";
import prisma from "@/utils/prisma";
import { validateScopesForRole } from "@/lib/apiKeys/permissions";

/** Fields returned for a key. Never includes the hash. */
export const API_KEY_SELECT = {
    id: true,
    name: true,
    description: true,
    keyPrefix: true,
    scopes: true,
    createdAt: true,
    lastUsedAt: true,
    expiresAt: true,
    usageCount: true,
    isActive: true,
    revokedAt: true,
} as const;

/** Same as `API_KEY_SELECT` plus the owner, for admin cross-user views. */
export const API_KEY_SELECT_WITH_OWNER = {
    ...API_KEY_SELECT,
    user: { select: { id: true, username: true } },
} as const;

export interface KeyManager {
    userId: string;
    role: TUserRoles;
    isAdmin: boolean;
}

/**
 * Key management is session-only: an API key can never create, edit or
 * revoke keys. Returns null unless the caller is an admin/editor session.
 * The role is read from the database, not the login token, which only holds
 * the role from sign-in.
 */
export async function getKeyManager(
    req: NextRequest,
): Promise<KeyManager | null> {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.sub) return null;
    const user = await prisma.users.findUnique({
        where: { id: token.sub },
        select: { role: true },
    });
    const role = user?.role as TUserRoles | undefined;
    if (role !== "admin" && role !== "editor") return null;
    return { userId: token.sub, role, isAdmin: role === "admin" };
}

/**
 * Revoke the user's active keys that hold scopes their (new) role cannot
 * grant, so a demotion does not leave keys that would revive on promotion.
 * Returns the number of keys revoked.
 */
export async function revokeKeysExceedingRole(
    userId: string,
    role: TUserRoles,
): Promise<number> {
    const keys = await prisma.apiKeys.findMany({
        where: { userId, isActive: true },
        select: { id: true, scopes: true },
    });
    const excessive = keys
        .filter((key) => !validateScopesForRole(key.scopes, role).ok)
        .map((key) => key.id);
    if (excessive.length === 0) return 0;
    const { count } = await prisma.apiKeys.updateMany({
        where: { id: { in: excessive } },
        data: { isActive: false, revokedAt: new Date() },
    });
    return count;
}
