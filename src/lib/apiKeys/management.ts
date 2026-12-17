import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import type { TUserRoles } from "@/types";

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
 */
export async function getKeyManager(
    req: NextRequest,
): Promise<KeyManager | null> {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    const role = token?.role as TUserRoles | undefined;
    if (!token?.sub || (role !== "admin" && role !== "editor")) return null;
    return { userId: token.sub, role, isAdmin: role === "admin" };
}
