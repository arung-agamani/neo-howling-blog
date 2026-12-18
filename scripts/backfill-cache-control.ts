/**
 * Give every media-library object (assets and their variants) the immutable
 * Cache-Control header by copying each object onto itself with replaced
 * metadata. Content type and custom metadata are preserved. No CloudFront
 * change is needed; copies already cached at the edge keep their old TTL
 * until they expire.
 *
 * Usage: bun scripts/backfill-cache-control.ts [--dry-run]
 */

import { CopyObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { IMMUTABLE_CACHE_CONTROL } from "../src/constants";
import prisma from "../src/utils/prisma";
import { s3Client } from "../src/utils/aws-client";

const dryRun = process.argv.includes("--dry-run");
const bucket = process.env.BUCKET_NAME;

async function fixKey(key: string): Promise<"updated" | "ok" | "missing"> {
    let head;
    try {
        head = await s3Client.send(
            new HeadObjectCommand({ Bucket: bucket, Key: key }),
        );
    } catch {
        return "missing";
    }
    if (head.CacheControl === IMMUTABLE_CACHE_CONTROL) return "ok";
    if (!dryRun) {
        await s3Client.send(
            new CopyObjectCommand({
                Bucket: bucket,
                CopySource: `${bucket}/${key.split("/").map(encodeURIComponent).join("/")}`,
                Key: key,
                MetadataDirective: "REPLACE",
                CacheControl: IMMUTABLE_CACHE_CONTROL,
                ContentType: head.ContentType,
                Metadata: head.Metadata,
            }),
        );
    }
    return "updated";
}

async function main() {
    const assets = await prisma.assets.findMany({
        where: { storageKey: { not: null } },
        select: { storageKey: true },
    });
    const variants = await prisma.assetVariant.findMany({
        select: { path: true },
    });
    const keys = [
        ...new Set([
            ...assets.map((asset) => asset.storageKey as string),
            ...variants.map((variant) => variant.path),
        ]),
    ];
    console.log(`${keys.length} object(s)${dryRun ? " (dry run)" : ""}.`);

    const counts = { updated: 0, ok: 0, missing: 0, failed: 0 };
    for (const key of keys) {
        try {
            counts[await fixKey(key)]++;
        } catch (error) {
            counts.failed++;
            console.error(`FAILED ${key}:`, error);
        }
    }
    console.log(counts);
}

main()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
