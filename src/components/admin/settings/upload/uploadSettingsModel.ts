import type {
    EditorUploadConfig,
    EditorUploadConfigResponse,
} from "@/hooks/api/useEditorUploadConfig";
import type {
    PostProcessingOperation,
    PostProcessingType,
} from "@/services/AssetService";
import { MAX_MEDIA_UPLOAD_BYTES } from "@/constants";

export const BYTES_PER_MIB = 1024 * 1024;

/** Presets cover the realistic range; the number input handles the rest. */
export const SIZE_PRESETS_MIB = [5, 10, 25];

export const COMMON_IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/avif",
    "image/svg+xml",
];

const MIME_PATTERN = /^[\w.+-]+\/[\w.+-]+$/;

export const OPERATION_LABEL: Record<PostProcessingType, string> = {
    resize: "Resize",
    compress: "Compress",
    convertFormat: "Convert format",
};

export const FIT_LABEL: Record<string, string> = {
    cover: "Fill frame",
    contain: "Fit inside",
    fill: "Stretch",
    inside: "Shrink only",
    outside: "Grow only",
};

export const FIELD_NAMES = [
    "enabled",
    "folder",
    "tags",
    "maxBytes",
    "allowedMimeTypes",
    "postProcessings",
] as const satisfies ReadonlyArray<keyof EditorUploadConfig>;

export type FieldName = (typeof FIELD_NAMES)[number];

export type FieldErrors = Partial<Record<FieldName, string>>;

/** What every settings section needs to read and edit one draft field. */
export interface UploadFieldControls {
    draft: EditorUploadConfig;
    defaults: EditorUploadConfig;
    errors: FieldErrors;
    setField: <K extends FieldName>(
        field: K,
        value: EditorUploadConfig[K],
    ) => void;
    resetField: (field: FieldName) => void;
    canResetField: (field: FieldName) => boolean;
}

export type UploadConfigData = EditorUploadConfigResponse["data"];

export function valuesEqual(a: unknown, b: unknown): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
}

export function validateDraft(draft: EditorUploadConfig): FieldErrors {
    const errors: FieldErrors = {};

    if (draft.folder.split("/").includes("..")) {
        errors.folder = "Folder must not contain '..' segments.";
    }
    if (!Number.isFinite(draft.maxBytes) || draft.maxBytes < 1) {
        errors.maxBytes = "Enter a size greater than zero.";
    } else if (draft.maxBytes > MAX_MEDIA_UPLOAD_BYTES) {
        errors.maxBytes = `Cannot exceed ${MAX_MEDIA_UPLOAD_BYTES / BYTES_PER_MIB} MiB.`;
    }
    if (draft.allowedMimeTypes.length === 0) {
        errors.allowedMimeTypes = "Add at least one accepted type.";
    } else if (
        draft.allowedMimeTypes.some((mime) => !MIME_PATTERN.test(mime))
    ) {
        errors.allowedMimeTypes =
            "Each type must look like image/png (type/subtype).";
    }
    if (
        draft.postProcessings.some(
            (operation) =>
                operation.type === "resize" &&
                !operation.config.width &&
                !operation.config.height,
        )
    ) {
        errors.postProcessings = "Each resize needs a width or a height.";
    }

    return errors;
}

export function createOperation(
    type: PostProcessingType,
): PostProcessingOperation {
    switch (type) {
        case "resize":
            return { type: "resize", config: {} };
        case "compress":
            return { type: "compress", config: {} };
        case "convertFormat":
            return { type: "convertFormat", config: { format: "jpeg" } };
    }
}
