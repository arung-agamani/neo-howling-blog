import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import type { Prisma } from "@prisma/client";
import prisma from "@/utils/prisma";
import { profileUpdateSchema } from "@/lib/profileForm";

const profileSelect = {
    id: true,
    username: true,
    name: true,
    email: true,
    role: true,
    birthday: true,
    gender: true,
    phone: true,
    avatarUrl: true,
    bio: true,
    dateCreated: true,
    lastAccess: true,
} as const;

export async function GET(req: NextRequest) {
    // Use NextAuth to get the session
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const email = token.email;

    const user = await prisma.users.findFirst({
        where: { email: email! },
        select: profileSelect,
    });
    if (!user) {
        return NextResponse.json(
            { message: "User not found" },
            { status: 404 },
        );
    }
    return NextResponse.json({
        user,
    });
}

// PATCH /api/v1/auth/me (signed-in user edits their own profile)
export async function PATCH(req: NextRequest) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.email) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const validation = profileUpdateSchema.safeParse(body);
    if (!validation.success) {
        return NextResponse.json(
            {
                message: validation.error.issues[0]?.message ?? "Invalid data",
                errors: validation.error.issues,
            },
            { status: 400 },
        );
    }

    const { birthday, ...rest } = validation.data;
    const data: Prisma.usersUpdateManyMutationInput = { ...rest };
    if (birthday !== undefined) {
        data.birthday = birthday === null ? null : new Date(birthday);
    }

    try {
        // The account is looked up by the session's email, never by a
        // client-supplied id, so a user can only ever edit themselves.
        const account = await prisma.users.findFirst({
            where: { email: token.email },
            select: { id: true },
        });
        if (!account) {
            return NextResponse.json(
                { message: "User not found" },
                { status: 404 },
            );
        }
        const user = await prisma.users.update({
            where: { id: account.id },
            data,
            select: profileSelect,
        });
        return NextResponse.json({ user });
    } catch (error) {
        console.error("Error updating profile:", error);
        return NextResponse.json(
            { message: "Failed to update profile" },
            { status: 500 },
        );
    }
}
