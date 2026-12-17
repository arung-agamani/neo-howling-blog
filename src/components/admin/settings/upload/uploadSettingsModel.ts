import type {
    UploadConfig,
    UploadConfigData,
    UploadProfileId,
} from "@/hooks/api/useUploadConfig";
import type {
    PostProcessingOperation,
    PostProcessingType,
} from "@/services/AssetService";

export const BYTES_PER_MIB = 1024 * 1024;

/** Profile-specific wording and presets for the shared settings form. */
export interface UploadProfileCopy {
    /** Used in aria labels, e.g. "editor image". */
    subject: string;
    statusDescription: string;
    statusTitle: string;
    statusHint: string;
    destinationDescription: string;
    tagsHint: string;
    sizeHint: string;
    folderPlaceholder: string;
    envVar: string;
    /** Presets cover the realistic range; the number input handles the rest. */
    sizePresetsMib: number[];
}

export const PROFILE_COPY: Record<UploadProfileId, UploadProfileCopy> = {
    editor: {
        subject: "editor image",
        statusDescription:
            "Controls whether images can be pasted or dropped into the v2 editor. Media Library uploads are unaffected.",
        statusTitle: "Accept editor image uploads",
        statusHint:
            "When off, the server rejects editor uploads even if the editor still accepts a drop.",
        destinationDescription:
            "Where editor uploads are stored and how they are tagged in the Media Library.",
        tagsHint:
            "Applied to every editor upload and usable as a filter in the Media Library.",
        sizeHint: "Larger files must be uploaded through the Media Library.",
        folderPlaceholder: "images/post-inline",
        envVar: "EDITOR_UPLOAD_DEFAULTS",
        sizePresetsMib: [5, 10, 25],
    },
    sharex: {
        subject: "ShareX",
        statusDescription:
            "Controls whether the ShareX custom uploader endpoint accepts files. API keys still need the ShareX upload permission.",
        statusTitle: "Accept ShareX uploads",
        statusHint:
            "When off, the server rejects every ShareX upload, even with a valid key.",
        destinationDescription:
            "Where ShareX uploads are stored and how they are tagged in the Media Library.",
        tagsHint:
            "Applied to every ShareX upload, in addition to the fixed `sharex` tag that marks them for delete links.",
        sizeHint:
            "Capped by the hosting request body limit; larger files must go through the Media Library.",
        folderPlaceholder: "sharex",
        envVar: "SHAREX_UPLOAD_DEFAULTS",
        sizePresetsMib: [1, 2, 4],
    },
};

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
] as const satisfies ReadonlyArray<keyof UploadConfig>;

export type FieldName = (typeof FIELD_NAMES)[number];

export type FieldErrors = Partial<Record<FieldName, string>>;

/** What every settings section needs to read and edit one draft field. */
export interface UploadFieldControls {
    draft: UploadConfig;
    defaults: UploadConfig;
    errors: FieldErrors;
    setField: <K extends FieldName>(
        field: K,
        value: UploadConfig[K],
    ) => void;
    resetField: (field: FieldName) => void;
    canResetField: (field: FieldName) => boolean;
    copy: UploadProfileCopy;
    /** Hard ceiling for `maxBytes` from the server. */
    maxBytesLimit: number;
}

export type { UploadConfigData };

export function valuesEqual(a: unknown, b: unknown): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
}

export function validateDraft(
    draft: UploadConfig,
    maxBytesLimit: number,
): FieldErrors {
    const errors: FieldErrors = {};

    if (draft.folder.split("/").includes("..")) {
        errors.folder = "Folder must not contain '..' segments.";
    }
    if (!Number.isFinite(draft.maxBytes) || draft.maxBytes < 1) {
        errors.maxBytes = "Enter a size greater than zero.";
    } else if (draft.maxBytes > maxBytesLimit) {
        errors.maxBytes = `Cannot exceed ${maxBytesLimit / BYTES_PER_MIB} MiB.`;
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
