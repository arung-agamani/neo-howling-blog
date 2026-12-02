import { z } from "zod";
import type { GalleryConfig } from "@/types/GalleryConfig";

export const galleryFormSchema = z
    .object({
        backgroundType: z.enum(["color", "image"]),
        color: z.string().trim(),
        imageUrl: z.string().trim(),
        size: z.string(),
        position: z.string(),
        repeat: z.enum(["no-repeat", "repeat", "repeat-x", "repeat-y"]),
        attachment: z.enum(["scroll", "fixed", "local"]),
        overlayEnabled: z.boolean(),
        overlayColor: z.string().trim(),
    })
    .superRefine((data, ctx) => {
        if (data.backgroundType === "color" && !data.color) {
            ctx.addIssue({
                code: "custom",
                message: "Color is required",
                path: ["color"],
            });
        }
        if (data.backgroundType !== "image") return;
        // The public gallery ignores a config whose image URL is not absolute.
        if (!z.string().url().safeParse(data.imageUrl).success) {
            ctx.addIssue({
                code: "custom",
                message: "Enter a full image URL (https://…)",
                path: ["imageUrl"],
            });
        }
        if (data.overlayEnabled && !data.overlayColor) {
            ctx.addIssue({
                code: "custom",
                message: "Overlay color is required",
                path: ["overlayColor"],
            });
        }
    });

export type GalleryFormValues = z.infer<typeof galleryFormSchema>;

export const GALLERY_FORM_DEFAULTS: GalleryFormValues = {
    backgroundType: "color",
    color: "#09090f",
    imageUrl: "",
    size: "cover",
    position: "center",
    repeat: "no-repeat",
    attachment: "scroll",
    overlayEnabled: false,
    overlayColor: "rgba(0,0,0,0.6)",
};

export function configToForm(config: GalleryConfig): GalleryFormValues {
    const bg = config.background;
    if (bg.type === "color") {
        return { ...GALLERY_FORM_DEFAULTS, color: bg.color };
    }
    return {
        ...GALLERY_FORM_DEFAULTS,
        backgroundType: "image",
        imageUrl: bg.imageUrl,
        size: bg.size,
        position: bg.position,
        repeat: bg.repeat,
        attachment: bg.attachment,
        overlayEnabled: bg.overlay?.enabled ?? false,
        overlayColor: bg.overlay?.color ?? GALLERY_FORM_DEFAULTS.overlayColor,
    };
}

export function formToConfig(values: GalleryFormValues): GalleryConfig {
    if (values.backgroundType === "color") {
        return { background: { type: "color", color: values.color } };
    }
    return {
        background: {
            type: "image",
            imageUrl: values.imageUrl,
            size: values.size,
            position: values.position,
            repeat: values.repeat,
            attachment: values.attachment,
            overlay: {
                enabled: values.overlayEnabled,
                color: values.overlayColor,
            },
        },
    };
}
