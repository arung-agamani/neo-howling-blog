import { TUserRoles } from "@/types";
import { getToken } from "next-auth/jwt";
import { headers } from "next/headers";
import { after, NextRequest, NextResponse } from "next/server";
import {
    validateApiKey,
    recordApiKeyUse,
    logApiKeyUsage,
} from "@/lib/ApiKey";
import { Forbidden, Unauthorized } from "@/app/api/responses";
import { hasPermission, roleAllowsPermission } from "@/lib/apiKeys/permissions";

/** Who is making the request, after authentication and authorization. */
export interface AccessContext {
    method: "session" | "api-key";
    userId: string;
    role: TUserRoles;
    apiKeyId?: string;
    scopes?: string[];
}

export interface AccessOptions {
    /** Roles allowed for sessions, and the owner roles allowed for keys. */
    roles: TUserRoles[];
    /** Permission an API key must hold, e.g. `posts:write`. */
    permission: string;
}

export type AccessResult =
    | { ok: true; auth: AccessContext }
    | {
          ok: false;
          response: NextResponse;
          /** Set when a real key was identified, so the denial can be logged. */
          apiKeyId?: string;
      };

/**
 * Extract the API key from the request.
 * Supports both "Authorization: Bearer nhb_..." and "X-API-Key: nhb_..." headers.
 */
export function extractApiKey(req: NextRequest): string | null {
    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer nhb_")) {
        return authHeader.slice("Bearer ".length);
    }

    const apiKeyHeader = req.headers.get("x-api-key");
    if (apiKeyHeader?.startsWith("nhb_")) {
        return apiKeyHeader;
    }

    return null;
}

type Resolved =
    | { kind: "none" }
    | { kind: "session"; userId: string; role: TUserRoles }
    | {
          kind: "api-key";
          userId: string;
          role: TUserRoles;
          apiKeyId: string;
          scopes: string[];
      }
    | { kind: "bad-key"; error: string; apiKeyId?: string };

/**
 * A request that carries an API key is judged on the key alone; it never
 * falls back to a session cookie sent alongside it.
 */
async function resolveIdentity(req: NextRequest): Promise<Resolved> {
    const key = extractApiKey(req);
    if (key) {
        const result = await validateApiKey(key);
        if (
            result.valid &&
            result.userId &&
            result.apiKeyId &&
            result.scopes &&
            result.role
        ) {
            return {
                kind: "api-key",
                userId: result.userId,
                role: result.role,
                apiKeyId: result.apiKeyId,
                scopes: result.scopes,
            };
        }
        return {
            kind: "bad-key",
            error: result.error || "Invalid API key",
            apiKeyId: result.rejectedKeyId,
        };
    }

    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (token?.sub) {
        return {
            kind: "session",
            userId: token.sub,
            role: (token.role as TUserRoles) || "user",
        };
    }
    return { kind: "none" };
}

/** Pure decision for an already identified caller. */
function decide(identity: Resolved, options: AccessOptions): AccessResult {
    switch (identity.kind) {
        case "none":
            return { ok: false, response: Unauthorized() };
        case "bad-key":
            return {
                ok: false,
                apiKeyId: identity.apiKeyId,
                response: Unauthorized({ message: identity.error }),
            };
        case "session":
            if (!options.roles.includes(identity.role)) {
                return { ok: false, response: Unauthorized() };
            }
            return {
                ok: true,
                auth: {
                    method: "session",
                    userId: identity.userId,
                    role: identity.role,
                },
            };
        case "api-key": {
            const denied = (message: string) => ({
                ok: false as const,
                apiKeyId: identity.apiKeyId,
                response: Forbidden({
                    message,
                    required: options.permission,
                }),
            });
            if (!options.roles.includes(identity.role)) {
                return denied("The key owner's role no longer allows this");
            }
            if (!roleAllowsPermission(identity.role, options.permission)) {
                return denied("The key owner's role no longer allows this");
            }
            if (!hasPermission(identity.scopes, options.permission)) {
                return denied(
                    `API key lacks required permission: ${options.permission}`,
                );
            }
            return {
                ok: true,
                auth: {
                    method: "api-key",
                    userId: identity.userId,
                    role: identity.role,
                    apiKeyId: identity.apiKeyId,
                    scopes: identity.scopes,
                },
            };
        }
    }
}

/**
 * Authenticate and authorize a request: a session with an allowed role, or an
 * API key that holds `permission` while its owner's current role still
 * allows it. Counts key use after the response.
 */
export async function requireAccess(
    req: NextRequest,
    options: AccessOptions,
): Promise<AccessResult> {
    const identity = await resolveIdentity(req);
    const result = decide(identity, options);
    if (result.ok && result.auth.apiKeyId) {
        const apiKeyId = result.auth.apiKeyId;
        after(() => recordApiKeyUse(apiKeyId));
    }
    return result;
}

/**
 * Boolean access check with no usage counting, for routes that only vary
 * their response (e.g. showing drafts) rather than gating the request.
 */
export async function hasAccess(
    req: NextRequest,
    options: AccessOptions,
): Promise<boolean> {
    return decide(await resolveIdentity(req), options).ok;
}

/**
 * `hasAccess` for server components, which see the incoming headers (and
 * with them the session cookie) but no request object.
 */
export async function hasPageAccess(options: AccessOptions): Promise<boolean> {
    const req = new NextRequest("http://localhost/", {
        headers: await headers(),
    });
    return hasAccess(req, options);
}

function logUsage(
    req: NextRequest,
    apiKeyId: string | undefined,
    statusCode: number,
) {
    if (!apiKeyId) return;
    const ipAddress =
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        req.headers.get("x-real-ip") ||
        null;
    const params = {
        apiKeyId,
        endpoint: req.nextUrl.pathname,
        method: req.method,
        statusCode,
        ipAddress,
        userAgent: req.headers.get("user-agent"),
    };
    after(() => logApiKeyUsage(params));
}

/**
 * Wrap a route handler with `requireAccess`. The handler receives the
 * resolved `AccessContext`; API key requests are logged with the real
 * response status once the response has been sent.
 */
export function withAccess<Ctx = unknown>(
    options: AccessOptions,
    handler: (
        req: NextRequest,
        ctx: Ctx,
        auth: AccessContext,
    ) => Promise<Response> | Response,
) {
    return async (req: NextRequest, ctx: Ctx): Promise<Response> => {
        const access = await requireAccess(req, options);
        if (!access.ok) {
            logUsage(req, access.apiKeyId, access.response.status);
            return access.response;
        }
        try {
            const response = await handler(req, ctx, access.auth);
            logUsage(req, access.auth.apiKeyId, response.status);
            return response;
        } catch (error) {
            logUsage(req, access.auth.apiKeyId, 500);
            throw error;
        }
    };
}
