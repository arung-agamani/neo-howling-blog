import type { Prisma } from "@prisma/client";

/**
 * Posts that are not in the trash. On MongoDB a `null` filter does not match
 * documents missing the field, so unset counts as "not trashed" explicitly.
 */
export const notTrashed: Prisma.postsWhereInput = {
    OR: [{ deletedAt: null }, { deletedAt: { isSet: false } }],
};

/** Posts in the trash. */
export const trashed: Prisma.postsWhereInput = { deletedAt: { not: null } };

/** Posts the public may see: published and not in the trash. */
export const publicPost: Prisma.postsWhereInput = {
    AND: [{ isPublished: true }, notTrashed],
};
