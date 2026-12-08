import type { Prisma } from "@prisma/client";

/** Posts carrying ALL of these tags are diary entries. */
export const DIARY_TAGS = ["log", "diary", "nikki"];

/** Excludes diary entries; public lists use it unless diary is requested. */
export const withoutDiary: Prisma.postsWhereInput = {
    NOT: { AND: DIARY_TAGS.map((tag) => ({ tags: { has: tag } })) },
};
