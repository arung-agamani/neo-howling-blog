/**
 * Moves posts to the lifecycle fields the app now reads:
 *
 *   createdAt     earlier of the ObjectId timestamp and `datePosted`
 *                 (imported posts carry a `datePosted` older than their id)
 *   updatedAt     kept; missing → createdAt
 *   isPublished   kept; missing → false
 *   publishedAt   published posts → `datePosted`; drafts → null
 *   deletedAt     `deleted: true` without a timestamp → updatedAt; else null
 *   previousLinks missing → []
 *   link          missing → the post id (a provisional slug)
 *
 * The step is additive: `datePosted` and `deleted` stay so a deployment of
 * the previous release keeps working. Run it before deploying, since the new
 * Prisma schema cannot read posts without these fields. Once the new release
 * is live, `--cleanup` removes the old fields.
 *
 * Usage:
 *   bun scripts/migrate-post-lifecycle.ts             # dry run
 *   bun scripts/migrate-post-lifecycle.ts --apply     # write new fields
 *   bun scripts/migrate-post-lifecycle.ts --cleanup   # dry run of removal
 *   bun scripts/migrate-post-lifecycle.ts --cleanup --apply
 */

import { MongoClient, type AnyBulkWriteOperation, type Document } from "mongodb";

const apply = process.argv.includes("--apply");
const cleanup = process.argv.includes("--cleanup");

const isDate = (value: unknown): value is Date => value instanceof Date;

/** The `$set` that gives one post every lifecycle field, or null if done. */
function lifecyclePatch(post: Document): Record<string, unknown> | null {
    const set: Record<string, unknown> = {};
    const idTime: Date = post._id.getTimestamp();
    const datePosted = isDate(post.datePosted) ? post.datePosted : null;

    const createdAt = isDate(post.createdAt)
        ? post.createdAt
        : datePosted && datePosted < idTime
          ? datePosted
          : idTime;
    if (!isDate(post.createdAt)) set.createdAt = createdAt;

    const updatedAt = isDate(post.updatedAt) ? post.updatedAt : createdAt;
    if (!isDate(post.updatedAt)) set.updatedAt = updatedAt;

    const isPublished = post.isPublished === true;
    if (typeof post.isPublished !== "boolean") set.isPublished = isPublished;

    if (!("publishedAt" in post)) {
        // Legacy drafts count as never published.
        set.publishedAt = isPublished ? (datePosted ?? createdAt) : null;
    }

    if (!("deletedAt" in post) || (post.deleted === true && !isDate(post.deletedAt))) {
        set.deletedAt = post.deleted === true ? updatedAt : null;
    }

    if (!Array.isArray(post.previousLinks)) set.previousLinks = [];
    if (typeof post.link !== "string" || !post.link) {
        set.link = post._id.toHexString();
    }
    if (!Array.isArray(post.tags)) set.tags = [];

    return Object.keys(set).length > 0 ? set : null;
}

const show = (value: unknown) =>
    isDate(value) ? value.toISOString() : JSON.stringify(value);

async function migrate() {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    const client = new MongoClient(url);

    try {
        await client.connect();
        const posts = client.db().collection("posts");
        const mode = apply ? "Applying" : "Dry run (pass --apply to write)";

        if (cleanup) {
            console.log(`${mode}: removing datePosted and deleted.\n`);
            const missing = await posts.countDocuments({
                $or: [
                    { createdAt: { $exists: false } },
                    { publishedAt: { $exists: false } },
                    { deletedAt: { $exists: false } },
                ],
            });
            if (missing > 0) {
                throw new Error(
                    `${missing} posts lack lifecycle fields; run without --cleanup first`,
                );
            }
            const filter = {
                $or: [
                    { datePosted: { $exists: true } },
                    { deleted: { $exists: true } },
                ],
            };
            const count = await posts.countDocuments(filter);
            if (apply) {
                await posts.updateMany(filter, {
                    $unset: { datePosted: "", deleted: "" },
                });
            }
            console.log(`${count} posts ${apply ? "cleaned" : "would be cleaned"}.`);
            return;
        }

        console.log(`${mode}: adding lifecycle fields.\n`);
        const docs = await posts.find({}).toArray();
        const writes: AnyBulkWriteOperation[] = [];
        for (const post of docs) {
            const set = lifecyclePatch(post);
            if (!set) continue;
            console.log(`${post.title} (${post._id.toHexString()})`);
            for (const [field, value] of Object.entries(set)) {
                console.log(`    ${field}: ${show(value)}`);
            }
            writes.push({ updateOne: { filter: { _id: post._id }, update: { $set: set } } });
        }

        if (apply && writes.length > 0) await posts.bulkWrite(writes);
        console.log(
            `\n${writes.length} of ${docs.length} posts ${apply ? "updated" : "need updating"}.`,
        );
    } catch (error) {
        console.error("Migration failed:", error);
        process.exitCode = 1;
    } finally {
        await client.close();
    }
}

migrate();
