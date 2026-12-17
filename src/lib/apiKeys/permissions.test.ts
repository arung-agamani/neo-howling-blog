import {
    hasPermission,
    roleAllowsPermission,
    summarizeScopes,
    validateScopesForRole,
} from "./permissions";

describe("hasPermission", () => {
    it("matches exact, resource wildcard and full wildcard", () => {
        expect(hasPermission(["posts:write"], "posts:write")).toBe(true);
        expect(hasPermission(["posts:*"], "posts:delete")).toBe(true);
        expect(hasPermission(["*"], "sharex:upload")).toBe(true);
    });

    it("does not cross resources or actions", () => {
        expect(hasPermission(["posts:read"], "posts:write")).toBe(false);
        expect(hasPermission(["posts:*"], "media:read")).toBe(false);
        expect(hasPermission([], "posts:read")).toBe(false);
    });
});

describe("roleAllowsPermission", () => {
    it("requires the owner's current role to meet the minimum", () => {
        expect(roleAllowsPermission("editor", "posts:write")).toBe(true);
        expect(roleAllowsPermission("admin", "posts:write")).toBe(true);
        expect(roleAllowsPermission("user", "posts:write")).toBe(false);
        expect(roleAllowsPermission("guest", "sharex:upload")).toBe(false);
    });
});

describe("validateScopesForRole", () => {
    it("rejects unknown scopes", () => {
        expect(validateScopesForRole(["nope:read"], "admin").ok).toBe(false);
    });

    it("allows the full wildcard only for admins", () => {
        expect(validateScopesForRole(["*"], "admin").ok).toBe(true);
        expect(validateScopesForRole(["*"], "editor").ok).toBe(false);
    });

    it("accepts legacy asset and analytics scopes for editors", () => {
        expect(
            validateScopesForRole(["assets:*", "analytics:read"], "editor").ok,
        ).toBe(true);
    });
});

describe("summarizeScopes", () => {
    it("groups actions per resource", () => {
        expect(summarizeScopes(["media:read", "media:write", "tags:*"])).toEqual([
            "media: read, write",
            "tags: all",
        ]);
        expect(summarizeScopes(["*"])).toEqual(["Full access"]);
    });
});
