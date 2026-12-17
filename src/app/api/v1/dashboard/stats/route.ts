import { NextRequest, NextResponse } from "next/server";
import prisma from "@/utils/prisma";
import { withAccess } from "@/lib/v2auth";

export const dynamic = "force-dynamic";

// GET /api/v1/dashboard/stats (get dashboard statistics)
async function handleGet(req: NextRequest) {
    try {
        const totalPost = await prisma.posts.count();
        const unpubPost = await prisma.posts.count({
            where: { isPublished: false },
        });

        const recentPosts = await prisma.posts.findMany({
            where: {
                OR: [
                    {
                        deleted: {
                            isSet: false,
                        },
                    },
                    {
                        deleted: false,
                    },
                ],
            },
            orderBy: {
                datePosted: "desc",
            },
            take: 5,
            select: {
                id: true,
                title: true,
                description: true,
                link: true,
                isPublished: true,
            },
        });

        const tags = await prisma.tags.findMany({
            select: {
                name: true,
                count: true,
            },
            orderBy: {
                count: "desc",
            },
            take: 10,
        });

        const untaggedPosts = await prisma.posts.findMany({
            where: {
                tags: {
                    isEmpty: true,
                },
                OR: [
                    {
                        deleted: {
                            isSet: false,
                        },
                    },
                    {
                        deleted: false,
                    },
                ],
            },
            select: {
                id: true,
                title: true,
                description: true,
            },
            take: 5,
        });

        return NextResponse.json({
            message: "Dashboard stats",
            stats: {
                total: totalPost,
                unpublished: unpubPost,
                recentPosts,
                tags,
                untaggedPosts,
            },
        });
    } catch (error) {
        console.error("Error fetching dashboard stats:", error);
        return NextResponse.json(
            { error: "Failed to fetch dashboard stats" },
            { status: 500 }
        );
    }
}

export const GET = withAccess(
    { roles: ["admin", "editor", "user", "guest"], permission: "analytics:read" },
    handleGet,
);
