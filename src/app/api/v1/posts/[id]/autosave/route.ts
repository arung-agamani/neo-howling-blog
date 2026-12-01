import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { z } from "zod";
import prisma from "@/utils/prisma";
import {
    BadRequest,
    InternalServerError,
    NotFound,
    Unauthorized,
    UnprocessableEntity,
} from "@/app/api/responses";
import { verifyRole } from "@/hooks/useRoleAuth";
import {
    AutosaveError,
    AutosavePost,
    DeleteAutosaves,
    GetNewerAutosave,
} from "@/lib/PostAutosave";

export const dynamic = "force-dynamic";

const AutosaveBody = z.object({
    title: z.string().trim().min(1),
    description: z.string(),
    tags: z.array(z.string()),
    bannerUrl: z.string().optional(),
    blogContent: z.string(),
    blogContentDelta: z.string().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

/** Autosaves are per user, so the caller must resolve to a user row. */
async function authorize(req: NextRequest) {
    if (!(await verifyRole(req, ["admin", "editor"]))) return null;
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.email) return null;
    const user = await prisma.users.findFirst({
        where: { email: token.email },
        select: { id: true },
    });
    return user?.id ?? null;
}

const OBJECT_ID = /^[a-fA-F0-9]{24}$/;

// GET /api/v1/posts/[id]/autosave: the caller's autosave if newer than the post
export async function GET(req: NextRequest, { params }: Ctx) {
    const { id } = await params;
    const userId = await authorize(req);
    if (!userId) return Unauthorized();
    if (!OBJECT_ID.test(id)) return BadRequest();

    const slot = await GetNewerAutosave(id, userId);
    return NextResponse.json({
        success: true,
        data: slot
            ? {
                  title: slot.title,
                  description: slot.description,
                  tags: slot.tags,
                  bannerUrl: slot.bannerUrl,
                  blogContent: slot.blogContent,
                  blogContentDelta: slot.blogContentDelta,
                  updatedAt: slot.updatedAt,
              }
            : null,
    });
}

// PUT /api/v1/posts/[id]/autosave
export async function PUT(req: NextRequest, { params }: Ctx) {
    const { id } = await params;
    const userId = await authorize(req);
    if (!userId) return Unauthorized();
    if (!OBJECT_ID.test(id)) return BadRequest();

    const parsed = AutosaveBody.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return BadRequest({ errors: parsed.error.issues });

    try {
        const result = await AutosavePost(id, userId, parsed.data);
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        if (error instanceof AutosaveError) {
            return error.code === "not_found"
                ? NotFound()
                : UnprocessableEntity({ message: error.message });
        }
        console.error(error);
        return InternalServerError();
    }
}

// DELETE /api/v1/posts/[id]/autosave: discard the caller's autosave
export async function DELETE(req: NextRequest, { params }: Ctx) {
    const { id } = await params;
    const userId = await authorize(req);
    if (!userId) return Unauthorized();
    if (!OBJECT_ID.test(id)) return BadRequest();

    await DeleteAutosaves(id, userId);
    return NextResponse.json({ success: true });
}
