import type { TUserRoles } from "@/types";

export const DEFAULT_EXPIRY_DAYS = 90;
export const MAX_EXPIRY_DAYS = 365;

const DAY_MS = 24 * 60 * 60 * 1000;
/** Client clocks and "now + N days" presets drift a little from the server. */
const CLOCK_TOLERANCE_MS = DAY_MS;

export type ExpiryValidation =
    | { ok: true; expiresAt: Date | null }
    | { ok: false; error: string };

/** Expiry a new key gets when the caller does not choose one. */
export function defaultExpiry(now: Date = new Date()): Date {
    return new Date(now.getTime() + DEFAULT_EXPIRY_DAYS * DAY_MS);
}

/**
 * Check a chosen expiry: `null` (never) is admin-only, a date must be in the
 * future and at most a year away.
 */
export function validateExpiry(
    value: Date | null,
    role: TUserRoles,
    now: Date = new Date(),
): ExpiryValidation {
    if (value === null) {
        return role === "admin"
            ? { ok: true, expiresAt: null }
            : { ok: false, error: "Only admins can create keys that never expire" };
    }
    if (Number.isNaN(value.getTime()) || value <= now) {
        return { ok: false, error: "expiresAt must be in the future" };
    }
    const latest = now.getTime() + MAX_EXPIRY_DAYS * DAY_MS + CLOCK_TOLERANCE_MS;
    if (value.getTime() > latest) {
        return {
            ok: false,
            error: `expiresAt must be within ${MAX_EXPIRY_DAYS} days`,
        };
    }
    return { ok: true, expiresAt: value };
}
