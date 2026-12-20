/**
 * Normalizes tags stored on legacy posts: trims, lowercases, and dedupes
 * them the way post writes already do (`normalizeTags`).
 *
 * Older posts carry tags like " react" or "Javascript", while tag records
 * and every filter use the normalized name, so those posts never match a
 * tag filter or related-post lookup.
 *
 * Usage:
 *   bun scripts/normalize-post-tags.ts           # dry run, prints changes
 *   bun scripts/normalize-post-tags.ts --apply   # writes them
 *
 * Posts with no `tags` field at all get `[]`: Prisma reads them as empty,
 * but Mongo `NOT` filters (e.g. `withoutDiary`) skip documents missing the
 * field, so those posts silently drop out of every non-diary list.
 *
 * Tag records are already keyed by the normalized name (tag processing
 * trims and lowercases), so they need no rebuild afterwards.
 */

import { PrismaClient } from "@prisma/client";
import { normalizeTags } from "../src/services/tagSync";

const prisma = new PrismaClient();
const apply = process.argv.includes("--apply");

async function normalizePostTags() {
    console.log(apply ? "Applying tag normalization...\n" : "Dry run (pass --apply to write).\n");

    try {
        const posts = await prisma.posts.findMany({
            select: { id: true, title: true, tags: true },
        });
        const missing = (await prisma.posts.findRaw({
            filter: { tags: { $exists: false } },
            options: { projection: { _id: 1 } },
        })) as unknown as Array<{ _id: { $oid: string } }>;
        const missingTags = new Set(missing.map((doc) => doc._id.$oid));

        let changed = 0;
        for (const post of posts) {
            const tags = normalizeTags(post.tags);
            const same =
                tags.length === post.tags.length &&
                tags.every((tag, index) => tag === post.tags[index]);
            if (same && !missingTags.has(post.id)) continue;

            changed++;
            console.log(`[${apply ? "UPDATE" : "WOULD UPDATE"}] ${post.title} (${post.id})`);
            console.log(`    ${JSON.stringify(post.tags)}`);
            console.log(`  → ${JSON.stringify(tags)}`);
            if (apply) {
                // updateMany avoids reading back documents with legacy fields.
                await prisma.posts.updateMany({
                    where: { id: post.id },
                    data: { tags },
                });
            }
        }

        console.log(`\n${changed} of ${posts.length} posts ${apply ? "updated" : "need updating"}.`);
    } catch (error) {
        console.error("Tag normalization failed:", error);
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
}

normalizePostTags();
