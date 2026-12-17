/**
 * ShareX custom uploader (.sxcu) builder. Pure, so the admin UI can build and
 * download the file in the browser and tests can pin its shape.
 * https://getsharex.com/docs/custom-uploader
 */

/** Oldest ShareX release that supports every field used below. */
export const SXCU_VERSION = "13.1.0";

export const SHAREX_UPLOAD_PATH = "/api/v2/sharex/upload";

/** Shown where the user must paste the key (key is no longer retrievable). */
export const SXCU_KEY_PLACEHOLDER = "<paste your API key>";

export interface SxcuConfig {
    Version: string;
    Name: string;
    DestinationType: string;
    RequestMethod: "POST";
    RequestURL: string;
    Headers: { Authorization: string };
    Body: "MultipartFormData";
    FileFormName: "file";
    URL: string;
    ThumbnailURL: string;
    DeletionURL: string;
    ErrorMessage: string;
}

export interface BuildSxcuOptions {
    /** Site origin, e.g. `https://blog.example.com` (no trailing slash needed). */
    baseUrl: string;
    /** The raw key, or omit to emit a placeholder for the user to fill in. */
    apiKey?: string;
    /** Uploader name shown in ShareX. */
    name: string;
}

export function buildSxcu({
    baseUrl,
    apiKey,
    name,
}: BuildSxcuOptions): SxcuConfig {
    return {
        Version: SXCU_VERSION,
        Name: name,
        DestinationType: "ImageUploader, FileUploader",
        RequestMethod: "POST",
        RequestURL: `${baseUrl.replace(/\/+$/, "")}${SHAREX_UPLOAD_PATH}`,
        Headers: { Authorization: `Bearer ${apiKey ?? SXCU_KEY_PLACEHOLDER}` },
        Body: "MultipartFormData",
        FileFormName: "file",
        URL: "{json:url}",
        ThumbnailURL: "{json:thumbnailUrl}",
        DeletionURL: "{json:deletionUrl}",
        ErrorMessage: "{json:error}",
    };
}

/** Serialized .sxcu file content. */
export function serializeSxcu(config: SxcuConfig): string {
    return JSON.stringify(config, null, 2);
}

/** Safe download name: `<name>.sxcu`. */
export function sxcuFilename(name: string): string {
    const slug = name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    return `${slug || "sharex-uploader"}.sxcu`;
}
