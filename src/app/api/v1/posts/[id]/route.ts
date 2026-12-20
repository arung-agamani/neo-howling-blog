import { NextRequest, NextResponse } from "next/server";
import prisma from "@/utils/prisma";
import { z } from "zod";
import {
    BadRequest,
    InternalServerError,
} from "@/app/api/responses";
import {
    DeletePost,
    HardDeletePost,
    RestorePost,
    SetPostFeatured,
    SetPostPublished,
    UpdatePost,
} from "@/lib/Post";
import type { UpdatePostSchema } from "@/lib/Post";
import { hasAccess, withAccess } from "@/lib/v2auth";

const DeleteRequestParams = z.object({
    id: z.string(),
    hard: z.coerce.boolean().optional(),
});

type DeleteRequestParams = z.infer<typeof DeleteRequestParams>;

const updateFields = z.object({
    author: z.string().optional(),
    bannerUrl: z.string().optional(),
    blogContent: z.string().optional(),
    blogContentDelta: z.string().nullable().optional(),
    description: z.string().optional(),
    title: z.string().optional(),
    link: z.string().optional(),
    tags: z.array(z.string()).optional(),
}) satisfies z.ZodType<UpdatePostSchema>;

/** `update` is a manual save; the others change state, not content. */
const PatchRequest = z.discriminatedUnion("op", [
    updateFields.extend({ id: z.string(), op: z.literal("update") }),
    z.object({
        id: z.string(),
        op: z.literal("publish"),
        isPublished: z.boolean(),
    }),
    z.object({
        id: z.string(),
        op: z.literal("feature"),
        isFeatured: z.boolean(),
    }),
    z.object({ id: z.string(), op: z.literal("trash") }),
    z.object({ id: z.string(), op: z.literal("restore") }),
]);

export const dynamic = "force-dynamic";

export async function GET(
    req: NextRequest,
    props: { params: Promise<{ id: string; hard?: string }> }
) {
    const params = await props.params;
    const postId = params.id;
    const post = await prisma.posts.findUnique({
        where: { id: postId },
        select: {
            id: true,
            title: true,
            blogContent: true,
            blogContentDelta: true,
            author: true,
            createdAt: true,
            updatedAt: true,
            publishedAt: true,
            deletedAt: true,
            bannerUrl: true,
            description: true,
            tags: true,
            link: true,
            previousLinks: true,
            isPublished: true,
        },
    });

    if (!post) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Drafts and trashed posts are only readable by the people who edit them.
    if (
        (!post.isPublished || post.deletedAt) &&
        !(await hasAccess(req, {
            roles: ["admin", "editor"],
            permission: "posts:read",
        }))
    ) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    return NextResponse.json(post);
}

async function handlePatch(req: NextRequest) {
    const body = await req.json();
    const validate = PatchRequest.safeParse(body);
    if (!validate.success) return BadRequest({ errors: validate.error.issues });

    const request = validate.data;
    let updateRes;
    try {
        switch (request.op) {
            case "update": {
                const { id, op: _op, ...fields } = request;
                updateRes = await UpdatePost(id, fields);
                break;
            }
            case "publish":
                updateRes = await SetPostPublished(
                    request.id,
                    request.isPublished,
                );
                break;
            case "feature":
                updateRes = await SetPostFeatured(
                    request.id,
                    request.isFeatured,
                );
                break;
            case "trash":
                updateRes = await DeletePost(request.id);
                break;
            case "restore":
                updateRes = await RestorePost(request.id);
                break;
        }

        if (!updateRes) return InternalServerError();

        return NextResponse.json({
            message: "Post updated",
            data: updateRes,
        });
    } catch (error) {
        console.error(error);
        const errObj: any = {
            message: "Error happened with the route handler",
        };
        if (process.env.NODE_ENV === "development") errObj.error = error;
        return InternalServerError(errObj);
    }
}

async function handleDelete(
    req: NextRequest,
    props: { params: Promise<{ id: string; hard?: string }> }
) {
    const params = await props.params;
    const searchParams = req.nextUrl.searchParams;
    const id = params.id;
    const hard = searchParams.get("hard");
    const validate = DeleteRequestParams.safeParse({
        id,
        hard,
    });

    if (!validate.success) {
        return BadRequest(validate.error.issues);
    }

    let deleteRes;
    if (validate.data.hard) {
        deleteRes = await HardDeletePost(validate.data.id);
    } else {
        deleteRes = await DeletePost(validate.data.id);
    }

    if (!deleteRes) {
        return InternalServerError();
    }

    if (validate.data.hard) {
        return NextResponse.json({ message: "Post has been (hard) deleted " });
    }

    return NextResponse.json({ message: "Post marked as deleted" });
}

export const PATCH = withAccess(
    { roles: ["admin", "editor"], permission: "posts:write" },
    handlePatch,
);
export const DELETE = withAccess(
    { roles: ["admin", "editor"], permission: "posts:delete" },
    handleDelete,
);
