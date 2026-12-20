import type { posts } from "@prisma/client";

/** The fields both post layouts read. */
export type SitePost = Pick<
    posts,
    | "id"
    | "title"
    | "description"
    | "publishedAt"
    | "blogContent"
    | "tags"
    | "author"
    | "bannerUrl"
>;
