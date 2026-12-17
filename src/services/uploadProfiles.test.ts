/** @jest-environment node */
const findMany = jest.fn();
jest.mock("@/utils/prisma", () => ({
    __esModule: true,
    default: { config: { findMany: (...a: unknown[]) => findMany(...a) } },
}));

import { SHAREX_MAX_UPLOAD_BYTES } from "@/constants";
import { resolveUploadConfig, updateUploadConfig } from "./uploadProfiles";

beforeEach(() => {
    jest.clearAllMocks();
    findMany.mockResolvedValue([]);
    delete process.env.SHAREX_UPLOAD_DEFAULTS;
});

describe("resolveUploadConfig", () => {
    it("reads only the profile's own keys and ships disabled for ShareX", async () => {
        const res = await resolveUploadConfig("sharex");
        const keys: string[] = findMany.mock.calls[0][0].where.key.in;
        expect(keys.every((k) => k.startsWith("sharex.upload."))).toBe(true);
        expect(res.config.enabled).toBe(false);
        expect(res.limits.maxBytes).toBe(SHAREX_MAX_UPLOAD_BYTES);
    });

    it("ignores a stored size above the profile ceiling", async () => {
        findMany.mockResolvedValue([
            { key: "sharex.upload.maxBytes", value: String(50 * 1024 * 1024) },
        ]);
        const res = await resolveUploadConfig("sharex");
        expect(res.config.maxBytes).toBe(SHAREX_MAX_UPLOAD_BYTES);
        expect(res.sources.maxBytes).toBe("default");
    });

    it("applies the env defaults override per profile", async () => {
        process.env.SHAREX_UPLOAD_DEFAULTS = JSON.stringify({ enabled: true });
        expect((await resolveUploadConfig("sharex")).config.enabled).toBe(true);
    });
});

describe("updateUploadConfig", () => {
    it("rejects sizes above the ShareX ceiling", async () => {
        await expect(
            updateUploadConfig("sharex", { maxBytes: SHAREX_MAX_UPLOAD_BYTES + 1 }),
        ).rejects.toThrow();
    });
});
