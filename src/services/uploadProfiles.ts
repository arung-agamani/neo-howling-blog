import { ConfigType } from "@prisma/client";
import { z } from "zod";
import prisma from "@/utils/prisma";
import { normalizeStorageFolder, DEFAULT_UPLOAD_BASE_PATH } from "@/utils/storagePath";
import { MAX_MEDIA_UPLOAD_BYTES, SHAREX_MAX_UPLOAD_BYTES } from "@/constants";
import type { PostProcessingOperation } from "@/services/AssetService";

/**
 * Upload profiles: independently configured upload entry points that share one
 * settings model (folder, tags, size, MIME types, post-processing).
 *
 * - `editor`: v2 editor paste/drop uploads (`editor.upload.*`)
 * - `sharex`: ShareX custom uploader (`sharex.upload.*`)
 *
 * Resolution order per key: DB row -> env-overridable default. There is no
 * auto-creation of rows, so `<PROFILE>_UPLOAD_DEFAULTS` keeps taking effect
 * until an admin explicitly saves an override in the settings UI.
 */

export const UPLOAD_PROFILE_IDS = ["editor", "sharex"] as const;
export type UploadProfileId = (typeof UPLOAD_PROFILE_IDS)[number];

export function isUploadProfileId(value: unknown): value is UploadProfileId {
    return (UPLOAD_PROFILE_IDS as readonly unknown[]).includes(value);
}

export const UPLOAD_CONFIG_FIELDS = [
    "enabled",
    "folder",
    "tags",
    "maxBytes",
    "allowedMimeTypes",
    "postProcessings",
] as const;

export type UploadConfigField = (typeof UPLOAD_CONFIG_FIELDS)[number];

export interface UploadConfig {
    /** Whether uploads through this profile are accepted at all. */
    enabled: boolean;
    /** Storage folder prefix, relative to the upload base path. */
    folder: string;
    /** Tags applied to assets uploaded through this profile. */
    tags: string[];
    /** Maximum accepted file size in bytes. */
    maxBytes: number;
    /** Accepted MIME types. */
    allowedMimeTypes: string[];
    /** Post-processing operations applied after upload. */
    postProcessings: PostProcessingOperation[];
}

export type UploadConfigSource = "db" | "default";

export interface ResolvedUploadConfig {
    config: UploadConfig;
    sources: Record<UploadConfigField, UploadConfigSource>;
    defaults: UploadConfig;
    /** Storage key root, shown in the settings UI's path preview. */
    uploadBasePath: string;
    /** Hard limits the settings UI and validation must respect. */
    limits: { maxBytes: number };
}

const IMAGE_MIME_TYPES = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/avif",
    "image/svg+xml",
];

interface UploadProfile {
    /** Prefix of the `config` table keys, e.g. `editor.upload`. */
    keyPrefix: string;
    /** Env var holding a JSON object of default overrides. */
    envVar: string;
    /** Largest `maxBytes` an admin may configure. */
    maxBytesCeiling: number;
    codeDefaults: UploadConfig;
    descriptions: Record<UploadConfigField, string>;
}

export const UPLOAD_PROFILES: Record<UploadProfileId, UploadProfile> = {
    editor: {
        keyPrefix: "editor.upload",
        envVar: "EDITOR_UPLOAD_DEFAULTS",
        maxBytesCeiling: MAX_MEDIA_UPLOAD_BYTES,
        codeDefaults: {
            enabled: true,
            folder: "images/post-inline",
            tags: ["post-inline"],
            maxBytes: 10 * 1024 * 1024,
            allowedMimeTypes: IMAGE_MIME_TYPES,
            postProcessings: [],
        },
        descriptions: {
            enabled:
                "Whether the v2 editor accepts image paste/drop uploads. When disabled, drops are ignored.",
            folder:
                "Storage folder for editor-uploaded images, relative to the upload base path. Leave empty to use the dated default path.",
            tags: "JSON array of tags applied to assets uploaded from the editor.",
            maxBytes:
                "Maximum size in bytes for an editor paste/drop upload. Larger files must go through the Media Library.",
            allowedMimeTypes:
                'JSON array of accepted MIME types for editor uploads, e.g. ["image/png"].',
            postProcessings:
                "JSON array of post-processing operations (resize, compress, convertFormat) applied to editor uploads.",
        },
    },
    sharex: {
        keyPrefix: "sharex.upload",
        envVar: "SHAREX_UPLOAD_DEFAULTS",
        maxBytesCeiling: SHAREX_MAX_UPLOAD_BYTES,
        codeDefaults: {
            // Off until an admin opts in: the endpoint is reachable with a key.
            enabled: false,
            folder: "sharex",
            tags: ["sharex"],
            maxBytes: SHAREX_MAX_UPLOAD_BYTES,
            allowedMimeTypes: IMAGE_MIME_TYPES,
            postProcessings: [],
        },
        descriptions: {
            enabled:
                "Whether the ShareX custom uploader endpoint accepts uploads. When disabled, uploads are rejected.",
            folder:
                "Storage folder for ShareX uploads, relative to the upload base path. Leave empty to use the dated default path.",
            tags: "JSON array of tags applied to assets uploaded from ShareX.",
            maxBytes:
                "Maximum size in bytes for a ShareX upload. Capped by the hosting request body limit.",
            allowedMimeTypes:
                'JSON array of accepted MIME types for ShareX uploads, e.g. ["image/png"].',
            postProcessings:
                "JSON array of post-processing operations (resize, compress, convertFormat) applied to ShareX uploads.",
        },
    },
};

/** `config` table key for one profile field, e.g. `editor.upload.folder`. */
export function uploadConfigKey(
    profile: UploadProfileId,
    field: UploadConfigField,
): string {
    return `${UPLOAD_PROFILES[profile].keyPrefix}.${field}`;
}

function allConfigKeys(profile: UploadProfileId): string[] {
    return UPLOAD_CONFIG_FIELDS.map((field) => uploadConfigKey(profile, field));
}

const MIME_PATTERN = /^[\w.+-]+\/[\w.+-]+$/;

const PostProcessingOperationSchema = z.discriminatedUnion("type", [
    z.object({
        type: z.literal("resize"),
        config: z.object({
            width: z.number().int().positive().optional(),
            height: z.number().int().positive().optional(),
            fit: z
                .enum(["cover", "contain", "fill", "inside", "outside"])
                .optional(),
        }),
    }),
    z.object({
        type: z.literal("compress"),
        config: z.object({
            quality: z.number().min(1).max(100).optional(),
        }),
    }),
    z.object({
        type: z.literal("convertFormat"),
        config: z.object({
            format: z.enum(["jpeg", "png", "webp", "avif"]),
            quality: z.number().min(1).max(100).optional(),
        }),
    }),
]);

const FolderSchema = z
    .string()
    .transform(normalizeStorageFolder)
    .refine((folder) => !folder.split("/").includes(".."), {
        message: "Folder must not contain '..' segments",
    });

const TagsSchema = z.array(z.string().trim().min(1)).max(32);
const MimeTypesSchema = z.array(z.string().regex(MIME_PATTERN)).min(1);
const PostProcessingsSchema = z.array(PostProcessingOperationSchema);
const maxBytesSchema = (ceiling: number) =>
    z.number().int().positive().max(ceiling);

function fieldSchemas(profile: UploadProfileId) {
    return {
        enabled: z.boolean(),
        folder: FolderSchema,
        tags: TagsSchema,
        maxBytes: maxBytesSchema(UPLOAD_PROFILES[profile].maxBytesCeiling),
        allowedMimeTypes: MimeTypesSchema,
        postProcessings: PostProcessingsSchema,
    };
}

/**
 * Update payload. A `null` value clears that override so the default
 * (env-overridable) applies again; `undefined`/absent leaves it untouched.
 */
function updateSchema(profile: UploadProfileId) {
    const fields = fieldSchemas(profile);
    return z.object({
        enabled: fields.enabled.nullable().optional(),
        folder: fields.folder.nullable().optional(),
        tags: fields.tags.nullable().optional(),
        maxBytes: fields.maxBytes.nullable().optional(),
        allowedMimeTypes: fields.allowedMimeTypes.nullable().optional(),
        postProcessings: fields.postProcessings.nullable().optional(),
    });
}

/** Partial update; `null` clears an override. */
export type UpdateUploadConfigInput = {
    [K in UploadConfigField]?: UploadConfig[K] | null;
};

/**
 * Code defaults with the profile's env var (JSON) merged over them.
 * Invalid env values are ignored with a warning rather than crashing the app.
 */
export function getDefaultUploadConfig(profile: UploadProfileId): UploadConfig {
    const { envVar, codeDefaults } = UPLOAD_PROFILES[profile];
    const raw = process.env[envVar];
    if (!raw) return codeDefaults;

    try {
        const fields = fieldSchemas(profile);
        const parsed = z
            .object({
                enabled: fields.enabled.optional(),
                folder: fields.folder.optional(),
                tags: fields.tags.optional(),
                maxBytes: fields.maxBytes.optional(),
                allowedMimeTypes: fields.allowedMimeTypes.optional(),
                postProcessings: fields.postProcessings.optional(),
            })
            .parse(JSON.parse(raw));
        return { ...codeDefaults, ...parsed } as UploadConfig;
    } catch (error) {
        console.warn(
            `[uploadProfiles] Ignoring invalid ${envVar}:`,
            error,
        );
        return codeDefaults;
    }
}

function serializeValue(
    field: UploadConfigField,
    value: UploadConfig[UploadConfigField],
): string {
    switch (field) {
        case "enabled":
            return value ? "true" : "false";
        case "maxBytes":
        case "folder":
            return String(value);
        default:
            return JSON.stringify(value);
    }
}

function configValueType(field: UploadConfigField): ConfigType {
    switch (field) {
        case "enabled":
            return ConfigType.boolean;
        case "maxBytes":
            return ConfigType.number;
        case "folder":
            return ConfigType.string;
        default:
            return ConfigType.json;
    }
}

function warnInvalid(key: string, error: unknown) {
    console.warn(
        `[uploadProfiles] Invalid stored value for '${key}', using default.`,
        error,
    );
}

/**
 * Resolve the effective upload config of a profile. Each key independently
 * falls back to its env-overridable default when missing or invalid in the DB.
 */
export async function resolveUploadConfig(
    profile: UploadProfileId,
): Promise<ResolvedUploadConfig> {
    const defaults = getDefaultUploadConfig(profile);
    const { maxBytesCeiling } = UPLOAD_PROFILES[profile];
    const schemas = fieldSchemas(profile);
    const rows = await prisma.config.findMany({
        where: { key: { in: allConfigKeys(profile) } },
    });
    const stored: Record<string, string> = Object.fromEntries(
        rows.map((row) => [row.key, row.value]),
    );

    const config: UploadConfig = { ...defaults };
    const sources: Record<UploadConfigField, UploadConfigSource> = {
        enabled: "default",
        folder: "default",
        tags: "default",
        maxBytes: "default",
        allowedMimeTypes: "default",
        postProcessings: "default",
    };

    const enabledKey = uploadConfigKey(profile, "enabled");
    const enabledRaw = stored[enabledKey];
    if (enabledRaw !== undefined) {
        if (enabledRaw === "true" || enabledRaw === "false") {
            config.enabled = enabledRaw === "true";
            sources.enabled = "db";
        } else {
            warnInvalid(enabledKey, enabledRaw);
        }
    }

    const folderKey = uploadConfigKey(profile, "folder");
    const folderRaw = stored[folderKey];
    if (folderRaw !== undefined) {
        const parsed = schemas.folder.safeParse(folderRaw);
        if (parsed.success) {
            config.folder = parsed.data;
            sources.folder = "db";
        } else {
            warnInvalid(folderKey, parsed.error);
        }
    }

    const maxBytesKey = uploadConfigKey(profile, "maxBytes");
    const maxBytesRaw = stored[maxBytesKey];
    if (maxBytesRaw !== undefined) {
        const parsed = schemas.maxBytes.safeParse(Number(maxBytesRaw));
        if (parsed.success) {
            config.maxBytes = parsed.data;
            sources.maxBytes = "db";
        } else {
            warnInvalid(maxBytesKey, maxBytesRaw);
        }
    }

    const readJson = <T>(
        field: UploadConfigField,
        schema: z.ZodType<T>,
    ): T | undefined => {
        const key = uploadConfigKey(profile, field);
        const raw = stored[key];
        if (raw === undefined) return undefined;
        let value: unknown;
        try {
            value = JSON.parse(raw);
        } catch (error) {
            warnInvalid(key, error);
            return undefined;
        }
        const parsed = schema.safeParse(value);
        if (!parsed.success) {
            warnInvalid(key, parsed.error);
            return undefined;
        }
        return parsed.data;
    };

    const tags = readJson("tags", schemas.tags);
    if (tags) {
        config.tags = tags;
        sources.tags = "db";
    }

    const allowedMimeTypes = readJson(
        "allowedMimeTypes",
        schemas.allowedMimeTypes,
    );
    if (allowedMimeTypes) {
        config.allowedMimeTypes = allowedMimeTypes;
        sources.allowedMimeTypes = "db";
    }

    const postProcessings = readJson(
        "postProcessings",
        schemas.postProcessings,
    ) as PostProcessingOperation[] | undefined;
    if (postProcessings) {
        config.postProcessings = postProcessings;
        sources.postProcessings = "db";
    }

    return {
        config,
        sources,
        defaults,
        uploadBasePath: DEFAULT_UPLOAD_BASE_PATH,
        limits: { maxBytes: maxBytesCeiling },
    };
}

/**
 * Upsert the provided keys; `null` clears an override. Omitted keys keep
 * their current DB value or default. Returns the re-resolved config.
 */
export async function updateUploadConfig(
    profile: UploadProfileId,
    input: UpdateUploadConfigInput,
): Promise<ResolvedUploadConfig> {
    const parsed = updateSchema(profile).parse(input);
    const { descriptions } = UPLOAD_PROFILES[profile];
    const entries = Object.entries(parsed) as Array<
        [UploadConfigField, UploadConfig[UploadConfigField] | null]
    >;

    const clearedKeys: string[] = [];
    const upserts = [];

    for (const [field, value] of entries) {
        if (value === undefined) continue;
        const key = uploadConfigKey(profile, field);
        if (value === null) {
            clearedKeys.push(key);
            continue;
        }
        upserts.push(
            prisma.config.upsert({
                where: { key },
                update: {
                    value: serializeValue(field, value),
                    type: configValueType(field),
                    description: descriptions[field],
                },
                create: {
                    key,
                    value: serializeValue(field, value),
                    type: configValueType(field),
                    description: descriptions[field],
                },
            }),
        );
    }

    if (clearedKeys.length > 0 || upserts.length > 0) {
        await prisma.$transaction([
            ...(clearedKeys.length > 0
                ? [
                      prisma.config.deleteMany({
                          where: { key: { in: clearedKeys } },
                      }),
                  ]
                : []),
            ...upserts,
        ]);
    }

    return resolveUploadConfig(profile);
}

/**
 * Delete stored overrides so the env-overridable defaults apply again.
 * Without `fields`, every key of the profile is cleared.
 */
export async function resetUploadConfig(
    profile: UploadProfileId,
    fields?: UploadConfigField[],
): Promise<ResolvedUploadConfig> {
    const keys = fields
        ? fields.map((field) => uploadConfigKey(profile, field))
        : allConfigKeys(profile);

    await prisma.config.deleteMany({ where: { key: { in: keys } } });

    return resolveUploadConfig(profile);
}
