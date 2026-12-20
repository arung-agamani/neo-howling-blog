import Link from "next/link";
import prisma from "@/utils/prisma";
import { onlyDiary, publicPostPath } from "@/lib/diary";
import { publicPost } from "@/lib/postVisibility";
import LocalDate from "./LocalDate";
import SimplePager from "./SimplePager";

const PAGE_SIZE = 20;
const where = { AND: [publicPost, onlyDiary] };
const entrySelect = {
    id: true,
    title: true,
    description: true,
    publishedAt: true,
    link: true,
    tags: true,
} as const;

interface DiaryEntry {
    id: string;
    title: string;
    description: string;
    publishedAt: Date | null;
    link: string | null;
    tags: string[];
}

function DiaryEntryRow({ entry }: { entry: DiaryEntry }) {
    return (
        <li className="grid gap-1 py-5 sm:grid-cols-[9rem_1fr] sm:gap-6">
            <p className="simple-mono pt-1 text-xs text-muted-foreground">
                {entry.publishedAt && <LocalDate date={entry.publishedAt} />}
            </p>
            <div className="space-y-1">
                <h3 className="text-lg font-semibold leading-snug">
                    <Link href={publicPostPath(entry)} className="hover:underline">
                        {entry.title}
                    </Link>
                </h3>
                {entry.description && (
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                        {entry.description}
                    </p>
                )}
            </div>
        </li>
    );
}

/** The `/diary` page: every published diary entry, newest first. */
export default async function SimpleDiary({ page }: { page: number }) {
    const [entries, totalCount] = await Promise.all([
        prisma.posts.findMany({
            where,
            select: entrySelect,
            orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
            skip: (page - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
        }),
        prisma.posts.count({ where }),
    ]);
    const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

    return (
        <div className="space-y-10 pb-12">
            <section className="space-y-2 border-b pb-8">
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                    Diary
                </h1>
                <p className="max-w-2xl text-lg text-muted-foreground">
                    Day-to-day logs and personal notes, kept apart from the
                    regular posts.
                </p>
            </section>

            {entries.length === 0 ? (
                <p className="text-muted-foreground">No diary entries yet.</p>
            ) : (
                <ol className="divide-y">
                    {entries.map((entry) => (
                        <DiaryEntryRow key={entry.id} entry={entry} />
                    ))}
                </ol>
            )}

            <SimplePager page={page} totalPages={totalPages} basePath="/diary" />
        </div>
    );
}

/** The latest diary entries for the home page; nothing when there are none. */
export async function SimpleDiaryStrip() {
    const entries = await prisma.posts.findMany({
        where,
        select: entrySelect,
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
        take: 3,
    });
    if (entries.length === 0) return null;

    return (
        <section aria-label="From the diary" className="border-t pt-10">
            <div className="mb-2 flex items-baseline justify-between gap-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    From the diary
                </h2>
                <Link
                    href="/diary"
                    className="text-sm text-muted-foreground hover:text-foreground"
                >
                    All entries →
                </Link>
            </div>
            <ol className="divide-y">
                {entries.map((entry) => (
                    <DiaryEntryRow key={entry.id} entry={entry} />
                ))}
            </ol>
        </section>
    );
}
