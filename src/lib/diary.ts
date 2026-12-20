import type { Prisma } from "@prisma/client";

/** Posts carrying ALL of these tags are diary entries. */
export const DIARY_TAGS = ["log", "diary", "nikki"];

/** Only diary entries. */
export const onlyDiary: Prisma.postsWhereInput = {
    AND: DIARY_TAGS.map((tag) => ({ tags: { has: tag } })),
};

/** Excludes diary entries; public lists use it unless diary is requested. */
export const withoutDiary: Prisma.postsWhereInput = { NOT: onlyDiary };

export function isDiaryEntry(tags: readonly string[]): boolean {
    return DIARY_TAGS.every((tag) => tags.includes(tag));
}

/**
 * Public URL of a post. Diary entries live only under `/diary` and regular
 * posts only under `/post`; each route 404s for the other kind.
 */
export function publicPostPath(post: {
    id: string;
    link?: string | null;
    tags: readonly string[];
}): string {
    const slug = post.link || post.id;
    return isDiaryEntry(post.tags) ? `/diary/${slug}` : `/post/${slug}`;
}
