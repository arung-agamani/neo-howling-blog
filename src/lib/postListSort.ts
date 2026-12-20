import type { Prisma } from "@prisma/client";

export const POST_SORT_FIELDS = [
    "published",
    "created",
    "updated",
    "title",
] as const;
export type PostSortField = (typeof POST_SORT_FIELDS)[number];

export const POST_SORT_ORDERS = ["asc", "desc"] as const;
export type PostSortOrder = (typeof POST_SORT_ORDERS)[number];

export interface PostSort {
    field: PostSortField;
    order: PostSortOrder;
}

/** Public lists: newest publication first. */
export const DEFAULT_POST_SORT: PostSort = { field: "published", order: "desc" };

/** Admin lists include drafts, which have no publish date yet. */
export const ADMIN_DEFAULT_POST_SORT: PostSort = {
    field: "created",
    order: "desc",
};

const PRISMA_FIELD: Record<
    PostSortField,
    "publishedAt" | "createdAt" | "updatedAt" | "title"
> = {
    published: "publishedAt",
    created: "createdAt",
    updated: "updatedAt",
    title: "title",
};

/** Unknown or missing values fall back to the default instead of failing. */
export function parsePostSort(
    field: string | null | undefined,
    order: string | null | undefined,
): PostSort {
    const validField = POST_SORT_FIELDS.find((value) => value === field);
    const validOrder = POST_SORT_ORDERS.find((value) => value === order);
    return {
        field: validField ?? DEFAULT_POST_SORT.field,
        order: validOrder ?? DEFAULT_POST_SORT.order,
    };
}

/** `id` is the tiebreaker so pages stay stable when many rows share a value. */
export function postOrderBy(sort: PostSort): Prisma.postsOrderByWithRelationInput[] {
    return [{ [PRISMA_FIELD[sort.field]]: sort.order }, { id: sort.order }];
}
