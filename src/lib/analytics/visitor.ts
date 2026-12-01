import { createHmac } from "node:crypto";

/**
 * Cookieless visitor id: HMAC(HMAC(secret, day), ip|userAgent), hex, 32 chars.
 *
 * The salt is derived from the secret and the calendar day, so nothing is
 * stored and the same person gets a different id on a different day. Returns
 * null when no secret is configured, so a missing secret can never fall back
 * to a guessable salt.
 */
export function visitorHash({
    ip,
    userAgent,
    day,
    secret,
}: {
    ip: string;
    userAgent: string;
    day: string;
    secret: string | undefined;
}): string | null {
    if (!secret) return null;

    const daySalt = createHmac("sha256", secret).update(day).digest();
    return createHmac("sha256", daySalt)
        .update(`${ip}|${userAgent}`)
        .digest("hex")
        .slice(0, 32);
}
