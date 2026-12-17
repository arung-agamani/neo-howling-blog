/** @jest-environment node */
import type { NextRequest } from "next/server";

const scheduled: (() => Promise<void> | void)[] = [];
const getToken = jest.fn();
const findUnique = jest.fn();
const update = jest.fn().mockResolvedValue({});
const logCreate = jest.fn().mockResolvedValue({});

jest.mock("next/server", () => {
    const actual = jest.requireActual("next/server");
    return { ...actual, after: (task: () => void) => scheduled.push(task) };
});
jest.mock("next-auth/jwt", () => ({
    getToken: (...args: unknown[]) => getToken(...args),
}));
jest.mock("@/utils/prisma", () => ({
    __esModule: true,
    default: {
        apiKeys: {
            findUnique: (...a: unknown[]) => findUnique(...a),
            update: (...a: unknown[]) => update(...a),
        },
        apiKeyUsageLogs: { create: (...a: unknown[]) => logCreate(...a) },
    },
}));

import { requireAccess, withAccess } from "./v2auth";

const KEY = "nhb_" + "a".repeat(40);
const opts = { roles: ["admin", "editor"] as ("admin" | "editor")[], permission: "posts:write" };

const req = (headers: Record<string, string> = {}) => {
    const r = new Request("http://localhost/api/v1/posts", {
        method: "POST",
        headers,
    }) as NextRequest;
    Object.defineProperty(r, "nextUrl", { value: new URL(r.url) });
    return r;
};

const keyRow = (over: Record<string, unknown> = {}) => ({
    id: "k1",
    userId: "u1",
    scopes: ["posts:write"],
    isActive: true,
    revokedAt: null,
    expiresAt: null,
    user: { role: "editor" },
    ...over,
});

beforeEach(() => {
    jest.clearAllMocks();
    scheduled.length = 0;
    getToken.mockResolvedValue(null);
});

const flush = async () => {
    for (const t of scheduled.splice(0)) await t();
};

describe("requireAccess with an API key", () => {
    it("grants a key holding the permission using a single query", async () => {
        findUnique.mockResolvedValue(keyRow());
        const res = await requireAccess(req({ authorization: `Bearer ${KEY}` }), opts);
        expect(res.ok).toBe(true);
        expect(findUnique).toHaveBeenCalledTimes(1);
        await flush();
        expect(update).toHaveBeenCalledTimes(1);
    });

    it("returns 403 naming the missing permission", async () => {
        findUnique.mockResolvedValue(keyRow({ scopes: ["posts:read"] }));
        const res = await requireAccess(req({ "x-api-key": KEY }), opts);
        expect(res.ok).toBe(false);
        if (!res.ok) {
            expect(res.response.status).toBe(403);
            expect((await res.response.json()).required).toBe("posts:write");
        }
    });

    it("stops working when the owner is demoted", async () => {
        findUnique.mockResolvedValue(keyRow({ scopes: ["*"], user: { role: "user" } }));
        const res = await requireAccess(req({ authorization: `Bearer ${KEY}` }), opts);
        expect(res.ok).toBe(false);
        if (!res.ok) expect(res.response.status).toBe(403);
    });

    it("rejects revoked and expired keys with 401", async () => {
        for (const over of [
            { isActive: false },
            { expiresAt: new Date(Date.now() - 1000) },
        ]) {
            findUnique.mockResolvedValue(keyRow(over));
            const res = await requireAccess(req({ authorization: `Bearer ${KEY}` }), opts);
            expect(res.ok).toBe(false);
            if (!res.ok) expect(res.response.status).toBe(401);
        }
    });

    it("never falls back to the session when a bad key is sent", async () => {
        getToken.mockResolvedValue({ sub: "u9", role: "admin" });
        findUnique.mockResolvedValue(null);
        const res = await requireAccess(req({ authorization: `Bearer ${KEY}` }), opts);
        expect(res.ok).toBe(false);
        expect(getToken).not.toHaveBeenCalled();
    });
});

describe("requireAccess with a session", () => {
    it("checks the role only", async () => {
        getToken.mockResolvedValue({ sub: "u1", role: "editor" });
        expect((await requireAccess(req(), opts)).ok).toBe(true);
        getToken.mockResolvedValue({ sub: "u1", role: "user" });
        const res = await requireAccess(req(), opts);
        expect(res.ok).toBe(false);
        if (!res.ok) expect(res.response.status).toBe(401);
    });
});

describe("withAccess", () => {
    it("logs key usage with the real response status after the response", async () => {
        findUnique.mockResolvedValue(keyRow());
        const handler = withAccess(opts, async () => new Response(null, { status: 201 }));
        await handler(req({ authorization: `Bearer ${KEY}` }), undefined);
        await flush();
        expect(logCreate.mock.calls[0][0].data).toMatchObject({
            apiKeyId: "k1",
            statusCode: 201,
            method: "POST",
        });
    });
});
