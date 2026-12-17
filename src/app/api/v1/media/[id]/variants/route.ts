import {
    InternalServerError,
    BadRequest,
    NotFound,
} from "@/app/api/responses";
import { withAccess } from "@/lib/v2auth";
import { assetService } from "@/services/AssetService";
import { IMAGE_SIZE_PRESETS } from "@/services/ImageService";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { FlattenErrors } from "@/lib/ZodError";

// Validation schemas
const GenerateVariantsSchema = z.object({
    presets: z
        .array(
            z.enum([
                "thumbnail",
                "medium",
                "medium_large",
                "large",
                "2048x2048",
            ]),
        )
        .optional(),
});

const DeleteVariantSchema = z.object({
    variantName: z.string().min(1, "Variant name is required"),
});

// GET /api/v1/media/[id]/variants - List all variants for a media item
async function handleGet(
    req: NextRequest,
    props: { params: Promise<{ id: string }> },
) {
    try {
        const params = await props.params;

        // Check if asset exists
        const asset = await assetService.getAssetById(params.id);
        if (!asset) {
            return NotFound({ message: "Media not found" });
        }

        const variants = await assetService.getAssetVariants(params.id);

        return NextResponse.json({
            success: true,
            data: variants,
        });
    } catch (error) {
        console.error("Error fetching variants:", error);
        return InternalServerError({
            message:
                error instanceof Error
                    ? error.message
                    : "Failed to fetch variants",
        });
    }
}

// POST /api/v1/media/[id]/variants - Generate variants for an image
async function handlePost(
    req: NextRequest,
    props: { params: Promise<{ id: string }> },
) {
    try {
        const params = await props.params;
        const body = await req.json();

        const parseResult = GenerateVariantsSchema.safeParse(body);

        if (!parseResult.success) {
            return BadRequest({
                message: "Invalid parameters",
                errors: FlattenErrors(parseResult.error),
            });
        }

        const presets = parseResult.data.presets || [
            "thumbnail",
            "medium",
            "large",
        ];

        const variants = await assetService.generateImageVariantsForAsset(
            params.id,
            undefined,
            presets as (keyof typeof IMAGE_SIZE_PRESETS)[],
        );

        return NextResponse.json(
            {
                success: true,
                message: "Variants generated successfully",
                data: variants,
            },
            { status: 201 },
        );
    } catch (error) {
        console.error("Error generating variants:", error);

        if (error instanceof Error && error.message === "Asset not found") {
            return NotFound({ message: "Media not found" });
        }

        if (
            error instanceof Error &&
            error.message === "Asset is not an image"
        ) {
            return BadRequest({
                message: "Only images can have variants generated",
            });
        }

        return InternalServerError({
            message:
                error instanceof Error
                    ? error.message
                    : "Failed to generate variants",
        });
    }
}

// DELETE /api/v1/media/[id]/variants - Delete a specific variant by name
async function handleDelete(
    req: NextRequest,
    props: { params: Promise<{ id: string }> },
) {
    try {
        const params = await props.params;
        const body = await req.json();

        const parseResult = DeleteVariantSchema.safeParse(body);

        if (!parseResult.success) {
            return BadRequest({
                message: "Invalid parameters",
                errors: FlattenErrors(parseResult.error),
            });
        }

        const { variantName } = parseResult.data;

        // Check if asset exists
        const asset = await assetService.getAssetById(params.id);
        if (!asset) {
            return NotFound({ message: "Media not found" });
        }

        // Find and delete the variant
        await assetService.deleteAssetVariantByName(params.id, variantName);

        return NextResponse.json({
            success: true,
            message: `Variant "${variantName}" deleted successfully`,
        });
    } catch (error) {
        console.error("Error deleting variant:", error);

        if (error instanceof Error && error.message === "Asset not found") {
            return NotFound({ message: "Media not found" });
        }

        if (error instanceof Error && error.message === "Variant not found") {
            return NotFound({ message: "Variant not found" });
        }

        return InternalServerError({
            message:
                error instanceof Error
                    ? error.message
                    : "Failed to delete variant",
        });
    }
}

export const GET = withAccess(
    { roles: ["admin", "editor"], permission: "media:read" },
    handleGet,
);

export const POST = withAccess(
    { roles: ["admin", "editor"], permission: "media:write" },
    handlePost,
);

export const DELETE = withAccess(
    { roles: ["admin", "editor"], permission: "media:delete" },
    handleDelete,
);
