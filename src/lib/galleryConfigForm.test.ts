/** @jest-environment node */
import { GalleryConfigSchema, type GalleryConfig } from "@/types/GalleryConfig";
import {
    GALLERY_FORM_DEFAULTS,
    configToForm,
    formToConfig,
    galleryFormSchema,
} from "./galleryConfigForm";

describe("galleryFormSchema", () => {
    it("rejects an image URL the public gallery would ignore", () => {
        const result = galleryFormSchema.safeParse({
            ...GALLERY_FORM_DEFAULTS,
            backgroundType: "image",
            imageUrl: "/media/bg.jpg",
        });
        expect(result.success).toBe(false);
    });

    it("requires an overlay color only when the overlay is on", () => {
        const base = {
            ...GALLERY_FORM_DEFAULTS,
            backgroundType: "image" as const,
            imageUrl: "https://example.com/bg.jpg",
            overlayColor: "",
        };
        expect(galleryFormSchema.safeParse(base).success).toBe(true);
        expect(
            galleryFormSchema.safeParse({ ...base, overlayEnabled: true }).success,
        ).toBe(false);
    });
});

describe("config <-> form", () => {
    it("round-trips an image config and the result passes the server schema", () => {
        const config: GalleryConfig = {
            background: {
                type: "image",
                imageUrl: "https://example.com/bg.jpg",
                size: "contain",
                position: "top left",
                repeat: "repeat-x",
                attachment: "fixed",
                overlay: { enabled: true, color: "rgba(0,0,0,0.3)" },
            },
        };
        const saved = formToConfig(configToForm(config));
        expect(saved).toEqual(config);
        expect(GalleryConfigSchema.safeParse(saved).success).toBe(true);
    });

    it("saves a color config without leftover image fields", () => {
        const saved = formToConfig({
            ...GALLERY_FORM_DEFAULTS,
            imageUrl: "https://example.com/old.jpg",
            color: "#123456",
        });
        expect(saved).toEqual({ background: { type: "color", color: "#123456" } });
    });
});
