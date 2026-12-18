import { InternalServerError, BadRequest } from "@/app/api/responses";
import {
    ListObjectsV2Command,
    DeleteObjectCommand,
    S3ServiceException,
    S3Client,
    PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { NextRequest, NextResponse } from "next/server";
import path from "path";
import mimeTypes from "mime-types";
import { z, ZodError } from "zod";
import { s3Client } from "@/utils/aws-client";
import { DeleteAssetRequestParams, GeneratePUTSignedURLParams } from "@/types";
import { FlattenErrors } from "@/lib/ZodError";
import { withAccess } from "@/lib/v2auth";
import { resolveUploadConfig } from "@/services/uploadProfiles";
import { DEFAULT_UPLOAD_BASE_PATH } from "@/utils/storagePath";

const client = new S3Client({
    region: "ap-southeast-1",
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_UPLOADER,
        secretAccessKey: process.env.AWS_SECRET_KEY_UPLOADER,
    },
});

// GET /api/v2/assets?prefix=...
async function handleGet(req: NextRequest) {
    const searchParams = req.nextUrl.searchParams;
    const prefix = searchParams.get("prefix") || "";

    try {
        const command = new ListObjectsV2Command({
            Bucket: process.env.BUCKET_NAME,
            Delimiter: "/",
            Prefix: prefix !== "/" ? prefix : "",
        });
        const res = await client.send(command);
        const files = [];
        const s3Objects = res.Contents;
        const s3Prefixes = res.CommonPrefixes;

        if (s3Objects) {
            files.push(
                ...s3Objects
                    .filter((obj) => obj.Key !== prefix)
                    .map((obj) => ({
                        id: obj.Key!,
                        name: path.basename(obj.Key!),
                        modDate: obj.LastModified,
                        size: obj.Size,
                        isDir: false,
                    }))
            );
        }
        if (s3Prefixes) {
            files.push(
                ...s3Prefixes.map((prefix) => ({
                    id: prefix.Prefix!,
                    name: path.basename(prefix.Prefix!),
                    isDir: true,
                }))
            );
        }

        return NextResponse.json({ files });
    } catch (error) {
        console.error(error);
        return InternalServerError();
    }
}

// POST /api/v2/assets (for presigned upload URL)
const UploadInputParams = z.object({
    name: z.string(),
    date: z.object({
        year: z.number(),
        month: z.number(),
        day: z.number(),
    }),
    mime: z.string(),
    size: z.number(),
});

/**
 * A key may only create new objects under the upload root, so `assets:write`
 * cannot replace existing files, escape the root or upload arbitrary types.
 */
async function presignCreateOnly(key: string, mime: string | undefined) {
    const segments = key.split("/");
    if (
        !key.startsWith(`${DEFAULT_UPLOAD_BASE_PATH}/`) ||
        segments.some((segment) => segment === "" || segment === "..")
    ) {
        return {
            error: `Key must be a clean path under ${DEFAULT_UPLOAD_BASE_PATH}/`,
        };
    }
    const { config } = await resolveUploadConfig("editor");
    const { allowedMimeTypes } = config;
    if (!mime || !allowedMimeTypes.includes(mime)) {
        return { error: `Unsupported file type '${mime ?? "unknown"}'` };
    }
    if (mimeTypes.lookup(key) !== mime) {
        return { error: `File extension does not match '${mime}'` };
    }
    const command = new PutObjectCommand({
        Bucket: process.env.BUCKET_NAME,
        Key: key,
        ContentType: mime,
        IfNoneMatch: "*",
    });
    // Sign Content-Type too, so the PUT cannot claim a type other than the
    // one validated here. The client must send both headers below.
    const signedUrl = await getSignedUrl(s3Client, command, {
        expiresIn: 600,
        signableHeaders: new Set(["content-type"]),
    });
    return {
        signedUrl,
        key,
        headers: { "Content-Type": mime, "If-None-Match": "*" },
    };
}

async function handlePost(req: NextRequest) {
    try {
        const body = await req.json();

        // Support both upload and upload-raw
        if (
            body &&
            body.prefix !== undefined &&
            body.filename !== undefined &&
            body.mime !== undefined
        ) {
            // upload-raw
            const parseRes = GeneratePUTSignedURLParams.safeParse(body);
            if (!parseRes.success) {
                return BadRequest({
                    success: false,
                    message: "Bad Request",
                    errors: FlattenErrors(parseRes.error),
                });
            }
            const { prefix, filename, mime } = parseRes.data;
            const presigned = await presignCreateOnly(
                `${prefix}${filename}`,
                mime,
            );
            if (presigned.error !== undefined) {
                return BadRequest({ message: presigned.error });
            }
            const { signedUrl, key, headers } = presigned;

            return NextResponse.json({
                message: "Presigned URL generated",
                signedUrl,
                key,
                headers,
                success: true,
            });
        } else {
            // Standard upload
            const parseRes = UploadInputParams.safeParse(body);
            if (!parseRes.success) {
                return BadRequest({
                    message: "Invalid request payload",
                });
            }
            const { date, name, mime } = parseRes.data;
            const presigned = await presignCreateOnly(
                `${DEFAULT_UPLOAD_BASE_PATH}/${date.year}/${date.month}/${date.day}/${name}`,
                mime,
            );
            if (presigned.error !== undefined) {
                return BadRequest({ message: presigned.error });
            }
            const { signedUrl, key, headers } = presigned;

            return NextResponse.json({
                message: "Presigned URL generated",
                data: signedUrl,
                key,
                headers,
            });
        }
    } catch (error) {
        if (error instanceof ZodError) {
            console.log(JSON.stringify(error));
            return BadRequest({
                message: "Invalid request payload",
            });
        }
        return InternalServerError();
    }
}

// DELETE /api/v2/assets?key=...
async function handleDelete(req: NextRequest) {
    try {
        const searchParams = req.nextUrl.searchParams;
        const parseRes = DeleteAssetRequestParams.safeParse({
            key: searchParams.get("key"),
        });
        if (!parseRes.success) {
            return BadRequest();
        }
        const command = new DeleteObjectCommand({
            Bucket: process.env.BUCKET_NAME,
            Key: parseRes.data.key,
        });
        await s3Client.send(command);

        return NextResponse.json({
            success: true,
            message: `Resource with key "${parseRes.data.key}" has been deleted`,
        });
    } catch (error) {
        let message = "Unknown error";
        if (error instanceof S3ServiceException) {
            message = `Error on asset deletion: ${error.name} - ${error.message}`;
        }
        console.log(message);
        console.log(error);
        return InternalServerError({
            message,
        });
    }
}

export const GET = withAccess(
    { roles: ["admin", "editor"], permission: "assets:read" },
    handleGet,
);
export const POST = withAccess(
    { roles: ["admin", "editor"], permission: "assets:write" },
    handlePost,
);
export const DELETE = withAccess(
    { roles: ["admin", "editor"], permission: "assets:delete" },
    handleDelete,
);
