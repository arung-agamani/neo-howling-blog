import type { TUserRoles } from "@/types";

/**
 * API key permission registry. Pure data and helpers, no server imports, so the
 * server guard and the admin UI share one source of truth.
 *
 * A scope is `*`, `resource:*` or `resource:action`. A key only ever acts with
 * the permissions it was granted AND that its owner's current role allows.
 */

export const ROLE_RANK: Record<TUserRoles, number> = {
    admin: 3,
    editor: 2,
    user: 1,
    guest: 0,
    "no-auth": -1,
};

/** True when `role` is at least as privileged as `minRole`. */
export function roleMeets(
    role: TUserRoles | undefined,
    minRole: TUserRoles,
): boolean {
    return ROLE_RANK[role ?? "no-auth"] >= ROLE_RANK[minRole];
}

export interface ApiKeyAction {
    action: string;
    label: string;
    description: string;
}

export interface ApiKeyResource {
    resource: string;
    label: string;
    description: string;
    /** Lowest role that may hold or use any permission of this resource. */
    minRole: TUserRoles;
    actions: ApiKeyAction[];
}

export const API_KEY_RESOURCES: ApiKeyResource[] = [
    {
        resource: "posts",
        label: "Posts",
        description: "Blog posts, drafts and trash",
        minRole: "editor",
        actions: [
            {
                action: "read",
                label: "Read",
                description: "Read drafts and trashed posts",
            },
            {
                action: "write",
                label: "Write",
                description: "Create, edit, publish and feature posts",
            },
            {
                action: "delete",
                label: "Delete",
                description: "Trash or permanently delete posts",
            },
        ],
    },
    {
        resource: "tags",
        label: "Tags",
        description: "Post tags",
        minRole: "editor",
        actions: [
            { action: "read", label: "Read", description: "List tags" },
            {
                action: "write",
                label: "Write",
                description: "Create, edit, merge and delete tags",
            },
        ],
    },
    {
        resource: "media",
        label: "Media library",
        description: "Media library items and processing",
        minRole: "editor",
        actions: [
            {
                action: "read",
                label: "Read",
                description: "List media and statistics",
            },
            {
                action: "write",
                label: "Write",
                description: "Upload, edit and process media",
            },
            {
                action: "delete",
                label: "Delete",
                description: "Delete media and variants",
            },
        ],
    },
    {
        resource: "assets",
        label: "Assets",
        description: "Raw assets and files",
        minRole: "editor",
        actions: [
            {
                action: "read",
                label: "Read",
                description: "Read and list assets",
            },
            {
                action: "write",
                label: "Write",
                description: "Upload new assets",
            },
            {
                action: "delete",
                label: "Delete",
                description: "Delete assets",
            },
        ],
    },
    {
        resource: "analytics",
        label: "Analytics",
        description: "Traffic and engagement reports",
        minRole: "editor",
        actions: [
            {
                action: "read",
                label: "Read",
                description: "Read analytics and dashboard statistics",
            },
        ],
    },
    {
        resource: "config",
        label: "Configuration",
        description: "Site configuration and settings",
        minRole: "editor",
        actions: [
            {
                action: "read",
                label: "Read",
                description: "Read configuration values",
            },
            {
                action: "write",
                label: "Write",
                description: "Create, change and delete configuration",
            },
        ],
    },
    {
        resource: "users",
        label: "Users",
        description: "User accounts",
        minRole: "editor",
        actions: [
            {
                action: "read",
                label: "Read",
                description: "List users and read profiles",
            },
        ],
    },
    {
        resource: "site",
        label: "Site",
        description: "Public site operations",
        minRole: "editor",
        actions: [
            {
                action: "revalidate",
                label: "Revalidate",
                description: "Trigger on-demand cache revalidation",
            },
        ],
    },
    {
        resource: "sharex",
        label: "ShareX",
        description: "ShareX custom uploader",
        minRole: "editor",
        actions: [
            {
                action: "upload",
                label: "Upload",
                description: "Upload files from ShareX",
            },
        ],
    },
];

export const ALL_SCOPE = "*";

/** Every concrete `resource:action` permission. */
export const API_KEY_PERMISSIONS: string[] = API_KEY_RESOURCES.flatMap((r) =>
    r.actions.map((a) => `${r.resource}:${a.action}`),
);

export type ApiKeyPermission = string;

/** Every scope a key may be granted: `*`, `resource:*` and each permission. */
export const API_KEY_VALID_SCOPES: string[] = [
    ALL_SCOPE,
    ...API_KEY_RESOURCES.map((r) => `${r.resource}:*`),
    ...API_KEY_PERMISSIONS,
];

const VALID_SCOPE_SET = new Set(API_KEY_VALID_SCOPES);

export function isValidScope(scope: string): boolean {
    return VALID_SCOPE_SET.has(scope);
}

/** Minimum role for a permission or `resource:*` scope; `*` needs admin. */
export function minRoleForScope(scope: string): TUserRoles {
    if (scope === ALL_SCOPE) return "admin";
    const resource = scope.split(":")[0];
    return (
        API_KEY_RESOURCES.find((r) => r.resource === resource)?.minRole ??
        "admin"
    );
}

/** Whether `scopes` grants `permission` (`*`, `resource:*` or exact match). */
export function hasPermission(
    scopes: readonly string[],
    permission: string,
): boolean {
    if (scopes.includes(ALL_SCOPE)) return true;
    if (scopes.includes(permission)) return true;
    const [resource] = permission.split(":");
    return scopes.includes(`${resource}:*`);
}

/**
 * Whether a key owned by `role` may exercise `permission` right now. The
 * role ceiling applies even when the key holds the scope.
 */
export function roleAllowsPermission(
    role: TUserRoles | undefined,
    permission: string,
): boolean {
    return roleMeets(role, minRoleForScope(permission));
}

export type ScopeValidation =
    | { ok: true }
    | { ok: false; error: string };

/**
 * Check scopes before a key is created or edited: each must be known and none
 * may exceed what the creator's own role allows.
 */
export function validateScopesForRole(
    scopes: readonly string[],
    role: TUserRoles | undefined,
): ScopeValidation {
    const unknown = scopes.filter((scope) => !isValidScope(scope));
    if (unknown.length > 0) {
        return { ok: false, error: `Invalid scopes: ${unknown.join(", ")}` };
    }
    const tooPrivileged = scopes.filter(
        (scope) => !roleMeets(role, minRoleForScope(scope)),
    );
    if (tooPrivileged.length > 0) {
        return {
            ok: false,
            error: `Your role cannot grant: ${tooPrivileged.join(", ")}`,
        };
    }
    return { ok: true };
}

/** Compact display summary, e.g. `media: read, write` / `Full access`. */
export function summarizeScopes(scopes: readonly string[]): string[] {
    if (scopes.includes(ALL_SCOPE)) return ["Full access"];
    const byResource = new Map<string, string[]>();
    for (const scope of scopes) {
        const [resource, action] = scope.split(":");
        const list = byResource.get(resource) ?? [];
        list.push(action);
        byResource.set(resource, list);
    }
    return Array.from(byResource, ([resource, actions]) =>
        actions.includes("*")
            ? `${resource}: all`
            : `${resource}: ${actions.join(", ")}`,
    );
}
