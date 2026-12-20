import { NextRequest, NextResponse } from "next/server";
import prisma from "@/utils/prisma";
import {
    BadRequest,
    InternalServerError,
} from "@/app/api/responses";
import { CreatePost, CreatePostPayload } from "@/lib/Post";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { parsePostSort, postOrderBy } from "@/lib/postListSort";
import { onlyDiary, withoutDiary } from "@/lib/diary";
import { notTrashed, publicPost, trashed } from "@/lib/postVisibility";
import { hasAccess, withAccess } from "@/lib/v2auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const CreatePostSchema = z.object({
    author: z.string(),
    title: z.string(),
    description: z.string(),
    tags: z.array(z.string()),
    bannerUrl: z.string().optional(),
    blogContent: z.string(),
    blogContentDelta: z.string().optional(),
    /** Created by autosave: keeps the id as a provisional slug. */
    autosave: z.boolean().optional(),
}) satisfies z.ZodType<CreatePostPayload & { autosave?: boolean }>;

const POST_STATUSES = ["all", "published", "draft", "trash"] as const;

type PostStatus = (typeof POST_STATUSES)[number];

// GET /api/v1/posts (list all posts)
export async function GET(req: NextRequest) {
    const searchParams = req.nextUrl.searchParams;
    // "related" query param is post ID or link to find related posts
    const related = searchParams.get("related");
    if (related) {
        // Decode URL-encoded identifier
        const decodedRelated = decodeURIComponent(related);

        // Check if it's a MongoDB ObjectId (24 hex characters)
        const isObjectId = /^[a-fA-F0-9]{24}$/.test(decodedRelated);

        // Find the post by either ID or link
        let post;
        if (isObjectId) {
            post = await prisma.posts.findUnique({
                where: { id: decodedRelated },
                select: { id: true, tags: true },
            });
        } else {
            post = await prisma.posts.findFirst({
                where: { link: decodedRelated },
                select: { id: true, tags: true },
            });
        }

        if (!post) {
            return BadRequest({ message: "Post not found" });
        }
        const tags = post.tags;
        if (tags.length === 0) {
            // get latest 5 posts if no tags
            const latestPosts = await prisma.posts.findMany({
                where: { AND: [publicPost, { id: { not: post.id } }] },
                take: 5,
                orderBy: { publishedAt: "desc" },
                select: {
                    id: true,
                    title: true,
                    description: true,
                    bannerUrl: true,
                    publishedAt: true,
                    link: true,
                    tags: true,
                },
            });
            return NextResponse.json({
                success: true,
                errors: [],
                data: latestPosts,
            });
        }
        const relatedPosts = await prisma.posts.findMany({
            where: {
                AND: [
                    publicPost,
                    { id: { not: post.id } },
                    { tags: { hasSome: tags } },
                ],
            },
            take: 5,
            orderBy: { publishedAt: "desc" },
            select: {
                id: true,
                title: true,
                description: true,
                bannerUrl: true,
                publishedAt: true,
                link: true,
                tags: true,
            },
        });
        return NextResponse.json({
            success: true,
            errors: [],
            data: relatedPosts,
        });
    }

    // Pagination parameters
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const pageSize = Math.max(
        1,
        Math.min(100, parseInt(searchParams.get("pageSize") || "10", 10)),
    );
    const skip = (page - 1) * pageSize;

    // Filter parameters
    const includeDiary = searchParams.get("includeDiary") === "true";
    const diaryOnly = searchParams.get("diaryOnly") === "true";
    const statusParam = searchParams.get("status") ?? "all";
    const requestedStatus = POST_STATUSES.includes(statusParam as PostStatus)
        ? (statusParam as PostStatus)
        : "all";
    // Drafts and trash are for the people who edit them; everyone else only
    // ever sees published posts, whatever status they ask for.
    const canSeeUnpublished = await hasAccess(req, {
        roles: ["admin", "editor"],
        permission: "posts:read",
    });
    const status: PostStatus = canSeeUnpublished
        ? requestedStatus
        : "published";
    const search = searchParams.get("search")?.trim() ?? "";
    const tagParam = searchParams.get("tags") ?? "";
    const sort = parsePostSort(
        searchParams.get("sortBy"),
        searchParams.get("sortOrder"),
    );
    const selectedTags = tagParam
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean);

    // Public lists hide diary entries unless asked; the diary feed passes
    // diaryOnly=true. Admin views pass includeDiary=true so every post stays
    // manageable.
    const baseFilter: Prisma.postsWhereInput = diaryOnly
        ? onlyDiary
        : includeDiary
          ? {}
          : withoutDiary;

    const statusFilter = (value: PostStatus): Prisma.postsWhereInput => {
        if (value === "trash") return trashed;
        if (value === "published") {
            return { AND: [{ isPublished: true }, notTrashed] };
        }
        if (value === "draft") {
            return { AND: [{ isPublished: false }, notTrashed] };
        }
        return notTrashed;
    };

    const filters: Prisma.postsWhereInput[] = [
        baseFilter,
        statusFilter(status),
    ];

    // Tag filter: posts carrying any of the selected tags (v1 semantics).
    if (selectedTags.length > 0) {
        filters.push({ tags: { hasSome: [...new Set(selectedTags)] } });
    }

    if (search) {
        // Posts store lowercase tag names, so partial tag search is resolved
        // against the tag collection first and then matched by membership.
        const matchingTags = await prisma.tags.findMany({
            where: { name: { contains: search, mode: "insensitive" } },
            select: { name: true },
            take: 50,
        });
        const tagCandidates = [
            ...new Set([
                search.toLowerCase(),
                ...matchingTags.map((tag) => tag.name.toLowerCase()),
            ]),
        ];

        filters.push({
            OR: [
                { title: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
                { author: { contains: search, mode: "insensitive" } },
                { tags: { hasSome: tagCandidates } },
            ],
        });
    }

    const whereClause: Prisma.postsWhereInput = { AND: filters };

    const [posts, totalCount, all, published, draft, trash] =
        await Promise.all([
            prisma.posts.findMany({
                where: whereClause,
                select: {
                    id: true,
                    title: true,
                    blogContent: false,
                    author: true,
                    createdAt: true,
                    updatedAt: true,
                    publishedAt: true,
                    deletedAt: true,
                    description: true,
                    tags: true,
                    bannerUrl: true,
                    isPublished: true,
                    link: true,
                },
                orderBy: postOrderBy(sort),
                skip,
                take: pageSize,
            }),
            prisma.posts.count({ where: whereClause }),
            prisma.posts.count({
                where: { AND: [baseFilter, statusFilter("all")] },
            }),
            prisma.posts.count({
                where: { AND: [baseFilter, statusFilter("published")] },
            }),
            prisma.posts.count({
                where: { AND: [baseFilter, statusFilter("draft")] },
            }),
            prisma.posts.count({
                where: { AND: [baseFilter, statusFilter("trash")] },
            }),
        ]);

    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

    return NextResponse.json({
        success: true,
        errors: [],
        data: posts,
        pagination: {
            page,
            pageSize,
            totalCount,
            totalPages,
            hasNextPage: page < totalPages,
            hasPreviousPage: page > 1,
        },
        counts: canSeeUnpublished
            ? { all, published, draft, trash }
            : { all: published, published, draft: 0, trash: 0 },
    });
}

// POST /api/v1/posts (create new post)
async function handlePost(req: NextRequest) {
    try {
        const body = await req.json();
        const validate = CreatePostSchema.safeParse(body);

        if (!validate.success) {
            return BadRequest({ errors: validate.error.issues });
        }

        const { autosave, ...payload } = validate.data;
        const res = await CreatePost(payload, { autosave });
        if (res) {
            const { v, ...cres } = res;
            return NextResponse.json({
                success: true,
                message: "Post created",
                data: cres,
            });
        }
        return InternalServerError({
            message: "Unknown error",
        });
    } catch (error) {
        console.error("Error creating post:", error);
        return InternalServerError({
            message: "Internal server error",
        });
    }
}

export const POST = withAccess(
    { roles: ["admin", "editor"], permission: "posts:write" },
    handlePost,
);
