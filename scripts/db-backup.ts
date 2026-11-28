#!/usr/bin/env bun
/**
 * Logical backup of the configured MongoDB database.
 *
 * The output is a directory of BSON files plus metadata, in the same layout
 * `mongorestore --dir` expects, so a backup can be restored with the official
 * MongoDB Database Tools even though this script only needs the Node driver.
 *
 * Usage:
 *   bun run db:backup
 *   bun run db:backup --out D:/backups
 *   bun run db:backup --db blogDatabase --no-verify
 *
 * Reads DATABASE_URL from the environment (Bun also loads .env). The URL is
 * never printed. Backups contain production data and must not be committed.
 *
 * Restore (DATABASE_URL includes the database name):
 *   mongorestore --uri "<DATABASE_URL>" --dir <backup-directory>/<database>
 *
 * With a connection string that omits the database path, the whole backup
 * directory can be restored instead:
 *   mongorestore --uri "mongodb+srv://…/?<options>" --dir <backup-directory>
 *
 * Note: this is a logical dump, not a point-in-time snapshot. Writes made
 * while the backup is running may be captured inconsistently across
 * collections.
 */
import { resolveSrv } from "node:dns/promises";
import { readFileSync } from "node:fs";
import {
    mkdir,
    open,
    readFile,
    rename,
    rm,
    stat,
    writeFile,
} from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { BSON, MongoClient, type Collection, type Document } from "mongodb";

interface CliOptions {
    out: string;
    database?: string;
    verify: boolean;
    help: boolean;
}

interface CollectionEntry {
    name: string;
    type: string;
    documents: number;
    bytes: number;
    indexes: number;
}

interface BackupManifest {
    format: "mongodb-bson-directory";
    mongorestoreCompatible: true;
    createdAt: string;
    database: string;
    host: string;
    collections: CollectionEntry[];
    totals: {
        collections: number;
        documents: number;
        bytes: number;
    };
    note: string;
}

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envFile = join(repoRoot, ".env");
const BATCH_BYTES = 4 * 1024 * 1024;
const VERIFY_CHUNK_BYTES = 4 * 1024 * 1024;

function parseArgs(argv: string[]): CliOptions {
    const options: CliOptions = {
        out: resolve(repoRoot, "backups"),
        verify: true,
        help: false,
    };

    for (let index = 0; index < argv.length; index++) {
        const arg = argv[index];
        if (arg === "--help" || arg === "-h") {
            options.help = true;
            continue;
        }
        if (arg === "--no-verify") {
            options.verify = false;
            continue;
        }
        if (arg === "--out" || arg === "--db") {
            const value = argv[++index];
            if (!value || value.startsWith("--")) {
                throw new Error(`${arg} requires a value`);
            }
            if (arg === "--out") options.out = resolve(value);
            else options.database = value;
            continue;
        }
        throw new Error(`Unknown argument: ${arg}`);
    }

    return options;
}

function printUsage() {
    console.log(`Usage: bun run db:backup [options]

Options:
  --out <dir>    Directory that will contain the backup (default: ./backups)
  --db <name>    Database name (default: taken from DATABASE_URL)
  --no-verify    Skip the read-back integrity check
  -h, --help     Show this message

Output is mongorestore-compatible: <out>/<db>-<timestamp>/<db>/
Restore (DATABASE_URL includes the database name):
  mongorestore --uri "<DATABASE_URL>" --dir <backup-directory>/<db>
Restore (connection string without a database path):
  mongorestore --uri "<connection-string>" --dir <backup-directory>
`);
}

function unquote(value: string) {
    return value.trim().replace(/^['"]|['"]$/g, "");
}

function readDatabaseUrl() {
    const fromEnvironment = process.env.DATABASE_URL;
    if (fromEnvironment?.trim()) return unquote(fromEnvironment);

    try {
        const match = /^DATABASE_URL=(.*)$/m.exec(readFileSync(envFile, "utf8"));
        if (match) return unquote(match[1].replace(/\r$/, ""));
    } catch {
        // Fall through to the explicit error below.
    }

    throw new Error(
        `DATABASE_URL is not set. Add it to ${envFile} or export it in the shell.`,
    );
}

function databaseNameFromUri(uri: string) {
    const withoutScheme = uri.replace(/^mongodb(?:\+srv)?:\/\//i, "");
    const withoutCredentials = withoutScheme.includes("@")
        ? withoutScheme.slice(withoutScheme.indexOf("@") + 1)
        : withoutScheme;
    const path = withoutCredentials.split("?")[0];
    const slash = path.indexOf("/");
    if (slash < 0 || slash === path.length - 1) return undefined;
    return decodeURIComponent(path.slice(slash + 1));
}

function hostnameFromUri(uri: string) {
    try {
        return new URL(uri).hostname;
    } catch {
        return "unknown";
    }
}

interface DnsAnswer {
    data: string;
}

/**
 * Some Windows/Node setups refuse c-ares SRV queries even though the OS
 * resolver works. Fall back to DNS-over-HTTPS to obtain the same records.
 */
async function resolveJsonDns(name: string, type: "SRV" | "TXT") {
    const endpoints = [
        `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`,
        `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`,
    ];
    let lastError: unknown;

    for (const endpoint of endpoints) {
        try {
            const response = await fetch(endpoint, {
                headers: { accept: "application/dns-json" },
                signal: AbortSignal.timeout(10000),
            });
            if (!response.ok) {
                throw new Error(`DNS-over-HTTPS returned HTTP ${response.status}`);
            }
            const payload = (await response.json()) as {
                Answer?: DnsAnswer[];
            };
            if (payload.Answer?.length) return payload.Answer;
            throw new Error("DNS-over-HTTPS returned no answers");
        } catch (error) {
            lastError = error;
        }
    }

    throw lastError instanceof Error
        ? lastError
        : new Error("DNS-over-HTTPS lookup failed");
}

function decodeTxtRecord(data: string) {
    return data
        .replace(/"\s+"/g, "")
        .replace(/^"|"$/g, "");
}

/**
 * Resolve a mongodb+srv URI to a standard seed-list URI when the local
 * c-ares resolver cannot answer SRV queries. Credentials are preserved.
 */
async function resolveConnectionString(uri: string) {
    if (!/^mongodb\+srv:\/\//i.test(uri)) {
        return { uri, viaFallback: false };
    }

    const match = /^mongodb\+srv:\/\/(?:([^@/]*)@)?([^/?#]+)(\/[^?#]*)?(\?[^#]*)?$/i.exec(
        uri,
    );
    if (!match) return { uri, viaFallback: false };

    const [, userinfo, hostname, path = "", query = ""] = match;

    try {
        await resolveSrv(`_mongodb._tcp.${hostname}`);
        return { uri, viaFallback: false };
    } catch {
        // Use the DoH fallback below.
    }

    const srvAnswers = await resolveJsonDns(
        `_mongodb._tcp.${hostname}`,
        "SRV",
    );
    const hosts = srvAnswers
        .map((answer) => answer.data.trim().split(/\s+/))
        .filter((parts) => parts.length >= 4)
        .map((parts) => ({
            host: parts[3].replace(/\.$/, ""),
            port: Number(parts[2]) || 27017,
        }));
    if (hosts.length === 0) {
        throw new Error("DNS-over-HTTPS returned no SRV records");
    }

    const params = new URLSearchParams(query.replace(/^\?/, ""));
    try {
        const txtAnswers = await resolveJsonDns(hostname, "TXT");
        for (const answer of txtAnswers) {
            const txt = decodeTxtRecord(answer.data);
            for (const pair of txt.split("&")) {
                const separator = pair.indexOf("=");
                if (separator <= 0) continue;
                params.set(
                    pair.slice(0, separator),
                    pair.slice(separator + 1),
                );
            }
        }
    } catch {
        // authSource/replicaSet may already be present in the URI.
    }

    if (!params.has("tls") && !params.has("ssl")) params.set("tls", "true");

    const seeds =
        params.get("loadBalanced") === "true" ? hosts.slice(0, 1) : hosts;
    const authority = seeds
        .map(({ host, port }) => `${host}:${port}`)
        .join(",");

    return {
        uri: `mongodb://${userinfo ? `${userinfo}@` : ""}${authority}${path}?${params.toString()}`,
        viaFallback: true,
    };
}

function sanitizeError(error: unknown, uri: string) {
    const raw = error instanceof Error ? error.message : String(error);
    return raw
        .replaceAll(uri, "<DATABASE_URL>")
        .replace(/mongodb(?:\+srv)?:\/\/[^\s"'`]+/gi, "<DATABASE_URL>");
}

function formatBytes(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    const units = ["KiB", "MiB", "GiB", "TiB"];
    let value = bytes / 1024;
    let unit = units[0];
    for (let index = 1; index < units.length && value >= 1024; index++) {
        value /= 1024;
        unit = units[index];
    }
    return `${value.toFixed(2)} ${unit}`;
}

function assertSafeFileName(name: string) {
    if (
        name.includes("/") ||
        name.includes("\\") ||
        name.includes("\0") ||
        name === "." ||
        name === ".."
    ) {
        throw new Error(
            `Collection name "${name}" cannot be used as a backup file name`,
        );
    }
}

async function writeCollection(
    collection: Collection<Document>,
    filePath: string,
) {
    const handle = await open(filePath, "w");
    let documents = 0;
    let bytes = 0;
    let pending: Buffer[] = [];
    let pendingBytes = 0;

    try {
        const cursor = collection.find({}, { batchSize: 1000 });
        for await (const document of cursor) {
            const serialized = Buffer.from(BSON.serialize(document));
            pending.push(serialized);
            pendingBytes += serialized.length;
            bytes += serialized.length;
            documents++;

            if (pendingBytes >= BATCH_BYTES) {
                await handle.write(Buffer.concat(pending, pendingBytes));
                pending = [];
                pendingBytes = 0;
            }
        }

        if (pending.length > 0) {
            await handle.write(Buffer.concat(pending, pendingBytes));
        }
    } finally {
        await handle.close();
    }

    return { documents, bytes };
}

async function countBsonDocuments(filePath: string) {
    const handle = await open(filePath, "r");
    let documents = 0;

    try {
        const { size } = await handle.stat();
        let offset = 0;
        let remainder = Buffer.alloc(0);

        while (offset < size) {
            const length = Math.min(VERIFY_CHUNK_BYTES, size - offset);
            const chunk = Buffer.allocUnsafe(length);
            const { bytesRead } = await handle.read(chunk, 0, length, offset);
            if (bytesRead === 0) break;
            offset += bytesRead;

            const data =
                remainder.length > 0
                    ? Buffer.concat([remainder, chunk.subarray(0, bytesRead)])
                    : chunk.subarray(0, bytesRead);

            let position = 0;
            while (position + 4 <= data.length) {
                const documentLength = data.readInt32LE(position);
                if (documentLength < 5) {
                    throw new Error(
                        `Corrupt BSON at byte ${offset - data.length + position} in ${filePath}`,
                    );
                }
                if (position + documentLength > data.length) break;
                BSON.deserialize(
                    data.subarray(position, position + documentLength),
                );
                position += documentLength;
                documents++;
            }

            remainder = Buffer.from(data.subarray(position));
        }

        if (remainder.length > 0) {
            throw new Error(`Truncated BSON document at the end of ${filePath}`);
        }
    } finally {
        await handle.close();
    }

    return documents;
}

async function verifyBackup(
    directory: string,
    manifest: BackupManifest,
): Promise<void> {
    const dumpDirectory = join(directory, manifest.database);
    for (const entry of manifest.collections) {
        const metadataPath = join(dumpDirectory, `${entry.name}.metadata.json`);
        JSON.parse(await readFile(metadataPath, "utf8"));

        if (entry.type === "view") continue;

        const count = await countBsonDocuments(
            join(dumpDirectory, `${entry.name}.bson`),
        );
        if (count !== entry.documents) {
            throw new Error(
                `Verification failed for "${entry.name}": manifest says ${entry.documents} documents, file contains ${count}`,
            );
        }
    }
}

async function main() {
    const options = parseArgs(process.argv.slice(2));
    if (options.help) {
        printUsage();
        return;
    }

    const uri = readDatabaseUrl();
    if (!/^mongodb(?:\+srv)?:\/\//i.test(uri)) {
        throw new Error("DATABASE_URL must be a mongodb:// or mongodb+srv:// URI");
    }

    const database = options.database ?? databaseNameFromUri(uri);
    if (!database) {
        throw new Error(
            "Could not determine the database name from DATABASE_URL; pass --db <name>.",
        );
    }

    const host = hostnameFromUri(uri);
    const connection = await resolveConnectionString(uri);
    if (connection.viaFallback) {
        console.log(
            "Local SRV lookup failed; resolved Atlas seeds over DNS-over-HTTPS.",
        );
    }
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const finalDirectory = join(options.out, `${database}-${timestamp}`);
    const partialDirectory = `${finalDirectory}.partial`;
    const dumpDirectory = join(partialDirectory, database);

    await mkdir(options.out, { recursive: true });
    await mkdir(dumpDirectory, { recursive: true });

    console.log(`Backing up "${database}" from ${host}`);
    console.log(`Destination: ${finalDirectory}`);
    console.log(
        "This is a logical dump, not a point-in-time snapshot; avoid writing while it runs.\n",
    );

    const client = new MongoClient(connection.uri, {
        appName: "neo-howling-blog-db-backup",
        serverSelectionTimeoutMS: 20000,
    });

    let finished = false;

    try {
        await client.connect();
        const db = client.db(database);
        await db.command({ ping: 1 });

        const infos = (await db.listCollections({}, { nameOnly: false }).toArray())
            .filter((info) => !info.name.startsWith("system."))
            .sort((left, right) => left.name.localeCompare(right.name));

        const collections: CollectionEntry[] = [];

        for (const info of infos) {
            const name = info.name;
            assertSafeFileName(name);
            const type = info.type ?? "collection";
            process.stdout.write(`- ${name} (${type}) … `);

            if (type === "view") {
                await writeFile(
                    join(dumpDirectory, `${name}.metadata.json`),
                    JSON.stringify(
                        {
                            collectionName: name,
                            type: "view",
                            options: info.options ?? {},
                            indexes: [],
                        },
                        null,
                        2,
                    ),
                );
                const entry: CollectionEntry = {
                    name,
                    type,
                    documents: 0,
                    bytes: 0,
                    indexes: 0,
                };
                collections.push(entry);
                console.log("view metadata");
                continue;
            }

            const collection = db.collection(name);
            const { documents, bytes } = await writeCollection(
                collection,
                join(dumpDirectory, `${name}.bson`),
            );

            let indexes: unknown[] = [];
            try {
                indexes = await collection.indexes();
            } catch (error) {
                console.warn(
                    `\n  warning: could not read indexes for "${name}": ${sanitizeError(error, uri)}`,
                );
            }

            await writeFile(
                join(dumpDirectory, `${name}.metadata.json`),
                JSON.stringify(
                    {
                        collectionName: name,
                        type: "collection",
                        options: info.options ?? {},
                        indexes,
                    },
                    null,
                    2,
                ),
            );

            collections.push({
                name,
                type,
                documents,
                bytes,
                indexes: indexes.length,
            });
            console.log(`${documents} documents, ${formatBytes(bytes)}`);
        }

        const manifest: BackupManifest = {
            format: "mongodb-bson-directory",
            mongorestoreCompatible: true,
            createdAt: new Date().toISOString(),
            database,
            host,
            collections,
            totals: {
                collections: collections.length,
                documents: collections.reduce(
                    (total, entry) => total + entry.documents,
                    0,
                ),
                bytes: collections.reduce(
                    (total, entry) => total + entry.bytes,
                    0,
                ),
            },
            note: "Logical dump, not a point-in-time snapshot. Restore with DATABASE_URL: mongorestore --uri \"<DATABASE_URL>\" --dir \"<this directory>/<database>\". With a database-less connection string: mongorestore --uri \"<connection-string>\" --dir \"<this directory>\".",
        };

        await writeFile(
            join(partialDirectory, "_manifest.json"),
            JSON.stringify(manifest, null, 2),
        );

        await rename(partialDirectory, finalDirectory);
        finished = true;

        if (options.verify) {
            process.stdout.write("\nVerifying archive … ");
            await verifyBackup(finalDirectory, manifest);
            console.log("ok");
        }

        console.log(`\nBackup complete: ${finalDirectory}`);
        console.log(
            `Collections: ${manifest.totals.collections} · Documents: ${manifest.totals.documents} · Size: ${formatBytes(manifest.totals.bytes)}`,
        );
        console.log(
            "The backup contains production data. Keep it out of version control.",
        );
        console.log(
            `Restore with: mongorestore --uri "<DATABASE_URL>" --dir "${join(finalDirectory, database)}"`,
        );
    } finally {
        await client.close();
        if (!finished) {
            await rm(partialDirectory, { recursive: true, force: true });
        }
    }
}

main().catch((error: unknown) => {
    const uri = (() => {
        try {
            return readDatabaseUrl();
        } catch {
            return "";
        }
    })();
    console.error(
        `\nBackup failed: ${uri ? sanitizeError(error, uri) : error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
});
