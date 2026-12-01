import { z } from "zod";

const MAX_BODY_CHARS = 4096;
export const MAX_ENGAGED_MS = 60 * 60 * 1000;

const viewId = z.string().regex(/^[\w-]{8,64}$/);
const path = z.string().min(1).max(512).startsWith("/");
// Free-text fields are truncated, not rejected: a long document.referrer or
// utm value must not cost us the whole page view.
const truncated = (max: number) =>
    z
        .string()
        .transform((value) => value.slice(0, max))
        .optional();
const utmField = truncated(128);

/** Body of POST /api/v2/analytics/track. */
export const trackSchema = z.object({
    viewId,
    path,
    postId: z
        .string()
        .regex(/^[a-f\d]{24}$/i)
        .optional(),
    isEntry: z.boolean().optional(),
    referrer: truncated(512),
    utm: z
        .object({
            source: utmField,
            medium: utmField,
            campaign: utmField,
        })
        .optional(),
});

/**
 * Body of the legacy POST /api/v1/analytics/track. Old clients also send
 * `referrer` and `visitorId`; both are ignored (the referrer was repeated on
 * every navigation, and visitor ids are now derived on the server).
 */
export const legacyTrackSchema = z.object({ path });

/** Body of POST /api/v2/analytics/engagement. Values are clamped, not rejected. */
export const engagementSchema = z.object({
    viewId,
    engagedMs: z
        .number()
        .finite()
        .transform((value) =>
            Math.min(Math.max(Math.round(value), 0), MAX_ENGAGED_MS),
        ),
    maxScroll: z
        .number()
        .finite()
        .transform((value) => Math.min(Math.max(Math.round(value), 0), 100)),
});

/**
 * Pathname only: no query, no hash, no trailing slash (except "/"). Case is
 * preserved and percent-encoding is left as sent.
 */
export function normalizePath(input: string): string {
    const pathname = input.split(/[?#]/, 1)[0].replace(/\/+$/, "");
    return pathname === "" ? "/" : pathname;
}

/**
 * Reads a small JSON body and validates it. Returns null for anything that is
 * too large, not JSON, or does not match the schema; callers answer 204 so
 * tracking never disturbs the page.
 */
export async function readJsonBody<S extends z.ZodTypeAny>(
    req: Request,
    schema: S,
): Promise<z.infer<S> | null> {
    const declaredLength = Number(req.headers.get("content-length"));
    if (declaredLength > MAX_BODY_CHARS) return null;

    const text = await req.text();
    if (text.length > MAX_BODY_CHARS) return null;

    try {
        const parsed = schema.safeParse(JSON.parse(text));
        return parsed.success ? parsed.data : null;
    } catch {
        return null;
    }
}
