/** @jest-environment node */
import { buildSxcu, sxcuFilename } from "./sxcu";
import { createDeleteToken, verifyDeleteToken } from "./deleteToken";

describe("buildSxcu", () => {
    it("targets the upload endpoint with a bearer key and json placeholders", () => {
        const config = buildSxcu({
            baseUrl: "https://blog.example.com/",
            apiKey: "nhb_abc",
            name: "Blog",
        });
        expect(config.RequestURL).toBe(
            "https://blog.example.com/api/v2/sharex/upload",
        );
        expect(config.Headers.Authorization).toBe("Bearer nhb_abc");
        expect(config.FileFormName).toBe("file");
        expect(config.URL).toBe("{json:url}");
        expect(config.DeletionURL).toBe("{json:deletionUrl}");
        expect(config.ErrorMessage).toBe("{json:error}");
    });

    it("emits a placeholder when no key is given", () => {
        const config = buildSxcu({ baseUrl: "https://x.dev", name: "n" });
        expect(config.Headers.Authorization).toContain("<paste your API key>");
    });

    it("makes a safe filename", () => {
        expect(sxcuFilename("My Blog / ShareX!")).toBe("my-blog-sharex.sxcu");
        expect(sxcuFilename("***")).toBe("sharex-uploader.sxcu");
    });
});

describe("delete token", () => {
    const original = process.env.SHAREX_DELETE_SECRET;
    afterEach(() => {
        process.env.SHAREX_DELETE_SECRET = original;
    });

    it("verifies only for the asset it was issued for", () => {
        process.env.SHAREX_DELETE_SECRET = "s1";
        const token = createDeleteToken("asset1");
        expect(verifyDeleteToken("asset1", token)).toBe(true);
        expect(verifyDeleteToken("asset2", token)).toBe(false);
    });

    it("rejects tampered tokens and a rotated secret", () => {
        process.env.SHAREX_DELETE_SECRET = "s1";
        const token = createDeleteToken("asset1");
        expect(verifyDeleteToken("asset1", token.slice(0, -2) + "AA")).toBe(false);
        expect(verifyDeleteToken("asset1", "")).toBe(false);
        process.env.SHAREX_DELETE_SECRET = "s2";
        expect(verifyDeleteToken("asset1", token)).toBe(false);
    });

    it("refuses to issue a token without a secret", () => {
        delete process.env.SHAREX_DELETE_SECRET;
        expect(() => createDeleteToken("a")).toThrow();
        expect(verifyDeleteToken("a", "x")).toBe(false);
    });
});
