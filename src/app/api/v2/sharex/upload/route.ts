import crypto from "crypto";
import mime from "mime-types";
import { NextRequest, NextResponse } from "next/server";
import { SHAREX_MAX_UPLOAD_BYTES } from "@/constants";
import { withAccess } from "@/lib/v2auth";
import { buildDeletionUrl, SHAREX_ASSET_TAG } from "@/lib/sharex/deleteToken";
import { assetService, InvalidImageError } from "@/services/AssetService";
import { resolveUploadConfig } from "@/services/uploadProfiles";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Multipart boundaries and headers add a little on top of the file bytes. */
const MULTIPART_OVERHEAD_BYTES = 16 * 1024;

/** ShareX shows `{json:error}`, so every failure carries an `error` string. */
const fail = (error: string, status: number) =>
    NextResponse.json({ error }, { status });

function sanitize(str: string): string {
    return str
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .substring(0, 50);
}

async function handleUpload(
    req: NextRequest,
    _ctx: unknown,
    auth: { userId: string },
) {
    const { config } = await resolveUploadConfig("sharex");
    if (!config.enabled) {
        return fail("ShareX uploads are disabled", 403);
    }
    const maxBytes = Math.min(config.maxBytes, SHAREX_MAX_UPLOAD_BYTES);
    const mib = (maxBytes / (1024 * 1024)).toFixed(1);

    const declared = Number(req.headers.get("content-length"));
    if (declared > maxBytes + MULTIPART_OVERHEAD_BYTES) {
        return fail(`File exceeds the ${mib} MiB upload limit`, 413);
    }

    let form: FormData;
    try {
        form = await req.formData();
    } catch {
        return fail("Expected a multipart/form-data body", 400);
    }

    const file = form.get("file");
    if (!(file instanceof File)) {
        return fail("Missing 'file' field", 400);
    }
    if (file.size === 0) return fail("File is empty", 400);
    if (file.size > maxBytes) {
        return fail(`File exceeds the ${mib} MiB upload limit`, 413);
    }

    const mimeType = (
        file.type.split(";")[0].trim() ||
        mime.lookup(file.name) ||
        ""
    ).toLowerCase();
    if (!config.allowedMimeTypes.includes(mimeType)) {
        return fail(
            `Unsupported file type '${mimeType || "unknown"}'. Allowed: ${config.allowedMimeTypes.join(", ")}`,
            415,
        );
    }

    const dot = file.name.lastIndexOf(".");
    const extension = dot > 0 ? file.name.slice(dot).toLowerCase() : "";
    const base = sanitize(dot > 0 ? file.name.slice(0, dot) : file.name) || "upload";
    const filename = `${Date.now()}-${crypto.randomBytes(3).toString("hex")}-${base}${extension}`;

    try {
        const asset = await assetService.ingestBuffer(
            {
                file: Buffer.from(await file.arrayBuffer()),
                filename,
                mimeType,
                uploaderId: auth.userId,
                folder: config.folder,
                tags: Array.from(new Set([SHAREX_ASSET_TAG, ...config.tags])),
                metadata: { source: "sharex", originalFilename: file.name },
            },
            {
                postProcessings: config.postProcessings,
                generateThumbnail: mimeType.startsWith("image/"),
            },
        );
        if (!asset) return fail("Upload failed", 500);

        const thumbnail = asset.variants.find(
            (variant) => variant.name === "thumbnail",
        );
        return NextResponse.json({
            url: asset.url,
            thumbnailUrl: thumbnail?.url ?? asset.url,
            deletionUrl: buildDeletionUrl(req.nextUrl.origin, asset.id),
        });
    } catch (error) {
        if (error instanceof InvalidImageError) {
            return fail(error.message, 415);
        }
        console.error("ShareX upload failed:", error);
        return fail("Upload failed", 500);
    }
}

const guarded = withAccess(
    { roles: ["admin", "editor"], permission: "sharex:upload" },
    handleUpload,
);

/** POST /api/v2/sharex/upload — ShareX custom uploader target (multipart `file`). */
export async function POST(req: NextRequest) {
    const res = await guarded(req, undefined);
    if (res.status === 401 || res.status === 403) {
        const body = await res
            .clone()
            .json()
            .catch(() => ({}) as { message?: string });
        // Keep ShareX's `{json:error}` populated for auth failures too.
        if (!body.error) {
            return NextResponse.json(
                { ...body, error: body.message ?? "Unauthorized" },
                { status: res.status },
            );
        }
    }
    return res;
}
