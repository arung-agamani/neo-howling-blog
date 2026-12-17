import crypto from "crypto";

/** Tag every ShareX upload carries; the delete endpoint refuses other assets. */
export const SHAREX_ASSET_TAG = "sharex";

function secret(): string | null {
    return process.env.SHAREX_DELETE_SECRET?.trim() || null;
}

function sign(assetId: string, key: string): Buffer {
    return crypto.createHmac("sha256", key).update(`sharex:${assetId}`).digest();
}

/**
 * Stateless delete token: HMAC-SHA256(SHAREX_DELETE_SECRET, "sharex:<id>").
 * Throws when the secret is not configured, so uploads fail loudly rather
 * than hand out links that can never work.
 */
export function createDeleteToken(assetId: string): string {
    const key = secret();
    if (!key) throw new Error("SHAREX_DELETE_SECRET is not configured");
    return sign(assetId, key).toString("base64url");
}

/** Constant-time check; false for a missing secret or a malformed token. */
export function verifyDeleteToken(assetId: string, token: string): boolean {
    const key = secret();
    if (!key || !token) return false;
    const expected = sign(assetId, key);
    const given = Buffer.from(token, "base64url");
    return (
        given.length === expected.length &&
        crypto.timingSafeEqual(given, expected)
    );
}

export function buildDeletionUrl(
    origin: string,
    assetId: string,
    token = createDeleteToken(assetId),
): string {
    return `${origin.replace(/\/+$/, "")}/sharex/delete/${assetId}?token=${token}`;
}
