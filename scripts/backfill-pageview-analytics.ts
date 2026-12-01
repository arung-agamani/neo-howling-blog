/**
 * Step 1 of V2_ANALYTICS_PLAN.md: prepare the production `PageView`
 * collection for the new analytics model.
 *
 * Usage:
 *   bun scripts/backfill-pageview-analytics.ts            # dry run (read-only)
 *   bun scripts/backfill-pageview-analytics.ts --apply    # make the changes
 *
 * What `--apply` does (all idempotent, nothing is ever deleted):
 *   1. Creates the three PageView indexes that are missing, using Prisma's
 *      default names so a later `prisma db push` sees them as its own.
 *   2. Sets `isBot` on rows that lack it (true when deviceType is "bot").
 *   3. Sets `postId` on `/post/<identifier>` rows that lack it, resolving the
 *      identifier like the post page does (ObjectId, then `link`, then title
 *      slug). Identifiers that match no post, or more than one, stay unset.
 *
 * It deliberately does NOT touch `path`, `referrer`, `channel` or
 * `referrerDomain`. The dry run reports how many paths would need
 * normalising so that can be decided from real data.
 *
 * The connection string is never printed; only the host name is.
 * Take a backup first: `bun run db:backup`.
 */
import { Prisma, PrismaClient } from "@prisma/client";
import { slugFromTitle } from "../src/utils/slug";

const COLLECTION = "PageView";
const REQUIRED_INDEXES = [
    { name: "PageView_timestamp_idx", key: { timestamp: 1 } },
    { name: "PageView_postId_timestamp_idx", key: { postId: 1, timestamp: 1 } },
    { name: "PageView_viewId_idx", key: { viewId: 1 } },
];
const POST_PATH = /^\/(?:v2\/)?post\/([^/]+)\/?$/;
const OBJECT_ID = /^[a-f\d]{24}$/i;
const SAMPLE_ROWS = 25;
// Posts renumbered after their views were recorded: old slug -> current link.
// Confirmed by the blog owner.
const RENAMED_SLUGS: Record<string, string> = {
    "日記62-utilitarian": "日記61-utilitarian",
    "日記37-stove-broke": "日記38-stove-broke",
    "日記63-dispenser": "日記62-dispenser",
};

const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();

interface PathStat {
    path: string;
    views: number;
}

interface PathGroupResult {
    cursor: { firstBatch: { _id: string; views: number }[] };
}

async function countRows(query: Prisma.InputJsonObject) {
    const result = (await prisma.$runCommandRaw({
        count: COLLECTION,
        query,
    })) as { n: number };
    return result.n;
}

function resolvePostIds(
    posts: { id: string; title: string; link: string | null }[],
) {
    const ids = new Set(posts.map((post) => post.id));
    const byLink = new Map<string, string | null>();
    const bySlug = new Map<string, string | null>();

    for (const post of posts) {
        for (const [map, key] of [
            [byLink, post.link],
            [bySlug, slugFromTitle(post.title)],
        ] as const) {
            if (!key) continue;
            // A key shared by two posts is ambiguous, so it resolves to nothing.
            map.set(key, map.has(key) ? null : post.id);
        }
    }

    return (path: string) => {
        const match = POST_PATH.exec(path);
        if (!match) return undefined;
        let identifier = match[1];
        try {
            identifier = decodeURIComponent(identifier);
        } catch {
            // Keep the raw segment.
        }
        if (OBJECT_ID.test(identifier) && ids.has(identifier.toLowerCase())) {
            return identifier.toLowerCase();
        }
        const current = RENAMED_SLUGS[identifier] ?? identifier;
        return byLink.get(current) ?? bySlug.get(current) ?? null;
    };
}

async function main() {
    let host = "unknown";
    try {
        host = new URL(process.env.DATABASE_URL ?? "").hostname;
    } catch {
        // Leave "unknown".
    }
    console.log(`Target host: ${host}`);
    console.log(
        apply
            ? "MODE: APPLY (changes will be written)\n"
            : "MODE: DRY RUN (read-only)\n",
    );

    const total = await countRows({});
    console.log(`PageView rows: ${total}`);

    // --- Indexes ---------------------------------------------------------
    const indexList = (await prisma.$runCommandRaw({
        listIndexes: COLLECTION,
    })) as { cursor: { firstBatch: { name: string; key: object }[] } };
    const existing = indexList.cursor.firstBatch;
    const existingKeys = new Set(
        existing.map((index) => JSON.stringify(index.key)),
    );
    const missingIndexes = REQUIRED_INDEXES.filter(
        (index) => !existingKeys.has(JSON.stringify(index.key)),
    );
    console.log(
        `\nExisting indexes: ${existing.map((index) => index.name).join(", ")}`,
    );
    console.log(
        `Indexes to create: ${missingIndexes.map((index) => index.name).join(", ") || "none"}`,
    );

    // --- isBot -----------------------------------------------------------
    const missingIsBot = await countRows({ isBot: null });
    const botRows = await countRows({ isBot: null, deviceType: "bot" });
    console.log(
        `\nisBot: ${missingIsBot} rows lack it -> ${botRows} become true, ${missingIsBot - botRows} become false`,
    );

    // --- postId ----------------------------------------------------------
    // $runCommandRaw returns an untyped document; this is the aggregate
    // reply shape for the pipeline below.
    const groupResult = (await prisma.$runCommandRaw({
        aggregate: COLLECTION,
        pipeline: [
            { $group: { _id: "$path", views: { $sum: 1 } } },
            { $sort: { views: -1 } },
        ],
        cursor: { batchSize: 10000 },
    })) as unknown as PathGroupResult;
    const paths = groupResult.cursor.firstBatch.map<PathStat>((row) => ({
        path: row._id,
        views: row.views,
    }));

    const posts = await prisma.posts.findMany({
        select: { id: true, title: true, link: true },
    });
    const resolve = resolvePostIds(posts);
    console.log(`\nPosts loaded for resolution: ${posts.length}`);
    console.log(`Distinct paths: ${paths.length}`);

    const postPaths = paths.filter((stat) => POST_PATH.test(stat.path));
    const resolved: { stat: PathStat; postId: string }[] = [];
    const unresolved: PathStat[] = [];
    for (const stat of postPaths) {
        const postId = resolve(stat.path);
        if (postId) resolved.push({ stat, postId });
        else unresolved.push(stat);
    }
    const sum = (rows: PathStat[]) =>
        rows.reduce((total, row) => total + row.views, 0);
    console.log(
        `Post paths: ${postPaths.length} (${sum(postPaths)} views) -> resolved ${resolved.length} paths / ${sum(resolved.map((row) => row.stat))} views, unresolved ${unresolved.length} paths / ${sum(unresolved)} views`,
    );
    console.log(
        `Views by distinct post: ${new Set(resolved.map((row) => row.postId)).size} posts`,
    );

    console.log(`\nTop ${SAMPLE_ROWS} paths:`);
    for (const stat of paths.slice(0, SAMPLE_ROWS)) {
        const postId = resolve(stat.path);
        const note =
            postId === undefined
                ? "not a post path"
                : postId
                  ? `-> ${postId}`
                  : "UNRESOLVED";
        console.log(`  ${String(stat.views).padStart(5)}  ${stat.path}  ${note}`);
    }
    if (unresolved.length > 0) {
        console.log("\nUnresolved post paths:");
        for (const stat of unresolved.slice(0, SAMPLE_ROWS)) {
            console.log(`  ${String(stat.views).padStart(5)}  ${stat.path}`);
        }
    }

    // --- Path normalisation (report only) --------------------------------
    const needsNormalising = paths.filter(
        (stat) =>
            /[?#]/.test(stat.path) ||
            (stat.path.length > 1 && stat.path.endsWith("/")),
    );
    const collapsed = new Set(
        paths.map((stat) =>
            stat.path.replace(/[?#].*$/, "").replace(/(.)\/+$/, "$1"),
        ),
    );
    console.log(
        `\nPaths with a query, hash or trailing slash: ${needsNormalising.length} (${sum(needsNormalising)} views); normalising would merge ${paths.length} paths into ${collapsed.size}. Not changed by this script.`,
    );

    if (!apply) {
        console.log("\nDRY RUN complete. Nothing was changed.");
        console.log("Re-run with --apply after reviewing the output above.");
        return;
    }

    // --- Apply -----------------------------------------------------------
    console.log("\nApplying...");

    if (missingIndexes.length > 0) {
        await prisma.$runCommandRaw({
            createIndexes: COLLECTION,
            indexes: missingIndexes,
        });
        console.log(`Created ${missingIndexes.length} index(es).`);
    }

    // Bots first so the catch-all update only sees the remaining rows.
    await prisma.$runCommandRaw({
        update: COLLECTION,
        updates: [
            {
                q: { isBot: null, deviceType: "bot" },
                u: { $set: { isBot: true } },
                multi: true,
            },
            { q: { isBot: null }, u: { $set: { isBot: false } }, multi: true },
        ],
    });

    if (resolved.length > 0) {
        await prisma.$runCommandRaw({
            update: COLLECTION,
            updates: resolved.map(({ stat, postId }) => ({
                q: { path: stat.path, postId: null },
                u: { $set: { postId: { $oid: postId } } },
                multi: true,
            })),
        });
    }

    console.log(`Rows still lacking isBot: ${await countRows({ isBot: null })}`);
    console.log(
        `Rows with postId: ${await countRows({ postId: { $ne: null } })}`,
    );
    console.log(`Total rows (unchanged): ${await countRows({})}`);
}

main()
    .catch((error: unknown) => {
        console.error(
            "Failed:",
            error instanceof Error
                ? error.message.replace(/mongodb(?:\+srv)?:\/\/[^\s"'`]+/gi, "<DATABASE_URL>")
                : error,
        );
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
