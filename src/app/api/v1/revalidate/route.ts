import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { BadRequest } from "../../responses";
import { withAccess } from "@/lib/v2auth";

/**
 * POST /api/v1/revalidate
 *
 * Triggers on-demand revalidation for one or more Next.js cached paths.
 * Body: { paths: string[] }
 *
 * Requires admin or editor role.
 */
async function handlePost(req: NextRequest) {
    const body = await req.json().catch(() => null);
    const paths: unknown = body?.paths;

    if (!Array.isArray(paths) || paths.length === 0) {
        return BadRequest({ message: "Body must contain a non-empty 'paths' array" });
    }

    for (const path of paths) {
        if (typeof path === "string") {
            revalidatePath(path);
        }
    }

    return NextResponse.json({
        success: true,
        message: `Revalidated ${paths.length} path(s)`,
        paths,
    });
}

export const POST = withAccess(
    { roles: ["admin", "editor"], permission: "site:revalidate" },
    handlePost,
);
