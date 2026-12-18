import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import bcrypt from "bcrypt";
import { isAlpha } from "validator";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import prisma from "@/utils/prisma";
import { verifyRole } from "@/hooks/useRoleAuth";
import {
    BadRequest,
    InternalServerError,
    NotFound,
    Unauthorized,
} from "@/app/api/responses";
import { withAccess } from "@/lib/v2auth";
import { revokeKeysExceedingRole } from "@/lib/apiKeys/management";

const userSelect = {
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

const UpdateUserRequest = z.object({
    username: z
        .string()
        .min(6)
        .max(32)
        .refine((value) => isAlpha(value), "Username should only be alphabet")
        .optional(),
    email: z.string().email().optional(),
    password: z
        .string()
        .min(8)
        .max(32)
        .regex(
            /^[A-Za-z0-9@]+$/,
            "Password should only be alphanumeric and the @ symbol",
        )
        .optional(),
    name: z.string().optional(),
    role: z.enum(["admin", "editor", "user", "guest"]).optional(),
    birthday: z.coerce.date().optional(),
    gender: z.enum(["male", "female"]).optional(),
    phone: z.string().optional(),
    avatarUrl: z.string().optional(),
    bio: z.string().optional(),
});

function isMissingRecord(error: unknown) {
    return (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === "P2025" || error.code === "P2023")
    );
}

async function handleGet(
    req: NextRequest,
    props: { params: Promise<{ id: string }> },
) {
    const params = await props.params;

    try {
        const user = await prisma.users.findUnique({
            where: { id: params.id },
            select: userSelect,
        });

        if (!user) {
            return NotFound({ message: "User not found" });
        }

        return NextResponse.json({ user });
    } catch (error) {
        if (isMissingRecord(error)) {
            return NotFound({ message: "User not found" });
        }
        console.error("Error fetching user:", error);
        return InternalServerError({ message: "Failed to fetch user" });
    }
}

export async function PATCH(
    req: NextRequest,
    props: { params: Promise<{ id: string }> },
) {
    const params = await props.params;
    if (!(await verifyRole(req, ["admin"]))) {
        return Unauthorized();
    }

    const body = await req.json();
    const validation = UpdateUserRequest.safeParse(body);
    if (!validation.success) {
        return BadRequest({
            message: "Validation error",
            errors: validation.error.issues,
        });
    }

    const { username, email, password, ...rest } = validation.data;
    const updateData: Prisma.usersUpdateInput = { ...rest };
    if (username !== undefined) updateData.username = username;
    if (email !== undefined) updateData.email = email;
    if (password !== undefined) {
        updateData.password = await bcrypt.hash(password, 10);
    }

    const conflicts = [
        ...(username !== undefined ? [{ username }] : []),
        ...(email !== undefined ? [{ email }] : []),
    ];
    if (conflicts.length > 0) {
        const existing = await prisma.users.findFirst({
            where: {
                id: { not: params.id },
                OR: conflicts,
            },
            select: { username: true, email: true },
        });
        if (existing) {
            return BadRequest({
                message:
                    existing.username === username
                        ? "Username is already taken"
                        : "Email is already in use",
            });
        }
    }

    try {
        const user = await prisma.users.update({
            where: { id: params.id },
            data: updateData,
            select: userSelect,
        });
        if (rest.role) {
            // The role change already succeeded; don't report it as failed.
            await revokeKeysExceedingRole(user.id, rest.role).catch((error) =>
                console.error("Failed to revoke keys after role change:", error),
            );
        }
        return NextResponse.json({ user });
    } catch (error) {
        if (isMissingRecord(error)) {
            return NotFound({ message: "User not found" });
        }
        console.error("Error updating user:", error);
        return InternalServerError({ message: "Failed to update user" });
    }
}

export async function DELETE(
    req: NextRequest,
    props: { params: Promise<{ id: string }> },
) {
    const params = await props.params;
    if (!(await verifyRole(req, ["admin"]))) {
        return Unauthorized();
    }

    const token = await getToken({
        req,
        secret: process.env.NEXTAUTH_SECRET,
    });
    if (token?.sub === params.id) {
        return BadRequest({ message: "You cannot delete your own account" });
    }

    try {
        await prisma.users.delete({ where: { id: params.id } });
        return NextResponse.json({
            success: true,
            message: "User deleted",
        });
    } catch (error) {
        if (isMissingRecord(error)) {
            return NotFound({ message: "User not found" });
        }
        console.error("Error deleting user:", error);
        return InternalServerError({ message: "Failed to delete user" });
    }
}

export const GET = withAccess(
    { roles: ["admin", "editor"], permission: "users:read" },
    handleGet,
);
