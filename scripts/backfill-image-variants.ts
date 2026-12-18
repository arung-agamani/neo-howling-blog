/**
 * Give every image a WebP `thumbnail` (400px) and `medium` (800px) variant so
 * the media library never has to load originals.
 *
 * Targets images that have no WebP thumbnail yet: assets uploaded without one
 * and the old 150px same-format thumbnails (replaced, S3 object included).
 * Safe to re-run; finished assets are skipped. SVGs are ignored.
 *
 * Usage: bun scripts/backfill-image-variants.ts [--limit N] [--dry-run]
 */

import prisma from "../src/utils/prisma";
import {
    assetService,
    DEFAULT_UPLOAD_VARIANT_PRESETS,
} from "../src/services/AssetService";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const limitIndex = args.indexOf("--limit");
const limit = limitIndex >= 0 ? Number(args[limitIndex + 1]) : Infinity;
if (!(limit > 0)) {
    console.error("--limit needs a positive number");
    process.exit(1);
}

const where = {
    type: "Image" as const,
    deletedAt: -1,
    uploadStatus: "Completed" as const,
    mimeType: { not: "image/svg+xml" },
    variants: {
        none: { name: "thumbnail", path: { endsWith: ".webp" } },
    },
};

async function main() {
    const total = await prisma.assets.count({ where });
    console.log(`${total} image(s) need variants${dryRun ? " (dry run)" : ""}.`);
    if (dryRun) return;

    let done = 0;
    let failed = 0;
    const failedIds: string[] = [];

    while (done + failed < Math.min(total, limit)) {
        const batch = await prisma.assets.findMany({
            where: { ...where, id: { notIn: failedIds } },
            select: { id: true, filename: true },
            take: 10,
        });
        if (batch.length === 0) break;

        for (const asset of batch) {
            try {
                const created = await assetService.generateImageVariantsForAsset(
                    asset.id,
                    undefined,
                    DEFAULT_UPLOAD_VARIANT_PRESETS,
                );
                // generateImageVariantsForAsset logs per-variant failures
                // instead of throwing; treat a short result as a failure.
                if (created.length < DEFAULT_UPLOAD_VARIANT_PRESETS.length) {
                    throw new Error("variant generation incomplete");
                }
                done++;
            } catch (error) {
                failed++;
                failedIds.push(asset.id);
                console.error(`FAILED ${asset.id} ${asset.filename}:`, error);
            }
            if (done + failed >= limit) break;
        }
        console.log(`${done} done, ${failed} failed of ${total}`);
    }
}

main()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
