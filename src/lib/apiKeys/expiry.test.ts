import {
    DEFAULT_EXPIRY_DAYS,
    defaultExpiry,
    validateExpiry,
} from "./expiry";

const now = new Date("2025-01-01T00:00:00Z");
const inDays = (days: number) => new Date(now.getTime() + days * 86400000);

describe("defaultExpiry", () => {
    it("is 90 days out", () => {
        expect(defaultExpiry(now)).toEqual(inDays(DEFAULT_EXPIRY_DAYS));
    });
});

describe("validateExpiry", () => {
    it("only lets admins create non-expiring keys", () => {
        expect(validateExpiry(null, "admin", now)).toEqual({
            ok: true,
            expiresAt: null,
        });
        expect(validateExpiry(null, "editor", now).ok).toBe(false);
    });

    it("rejects past and invalid dates", () => {
        expect(validateExpiry(inDays(-1), "admin", now).ok).toBe(false);
        expect(validateExpiry(now, "admin", now).ok).toBe(false);
        expect(validateExpiry(new Date("nope"), "admin", now).ok).toBe(false);
    });

    it("caps expiry at a year, tolerating the 365d preset", () => {
        expect(validateExpiry(inDays(365), "editor", now).ok).toBe(true);
        expect(validateExpiry(inDays(367), "admin", now).ok).toBe(false);
    });
});
