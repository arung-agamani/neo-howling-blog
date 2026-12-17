import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { isAlpha } from "validator";
import { z } from "zod";
import prisma from "@/utils/prisma";
import { verifyRole } from "@/hooks/useRoleAuth";
import {
    BadRequest,
    InternalServerError,
    NotFound,
    Unauthorized,
} from "@/app/api/responses";
import { withAccess } from "@/lib/v2auth";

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

const CreateUserRequest = z
    .object({
        username: z
            .string()
            .min(6)
            .max(32)
            .refine((value) => isAlpha(value), "Username should only be alphabet"),
        email: z.string().email(),
        password: z
            .string()
            .min(8)
            .max(32)
            .regex(
                /^[A-Za-z0-9@]+$/,
                "Password should only be alphanumeric and the @ symbol",
            ),
        confirmPassword: z.string(),
        name: z.string().optional(),
        role: z.enum(["admin", "editor", "user", "guest"]).default("user"),
        birthday: z.coerce.date().optional(),
        gender: z.enum(["male", "female"]).optional(),
        phone: z.string().optional(),
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: "Passwords don't match",
        path: ["confirmPassword"],
    });

async function handleGet(req: NextRequest) {
    const searchParams = req.nextUrl.searchParams;
    const username = searchParams.get("username");

    if (username) {
        // Get specific user by username
        const user = await prisma.users.findFirst({
            where: { username },
            select: userSelect,
        });

        if (!user) {
            return NotFound();
        }

        return NextResponse.json(user);
    }

    // Get all users
    const users = await prisma.users.findMany({
        select: userSelect,
    });
    return NextResponse.json({ users });
}

// POST /api/v1/users (create a user from the admin dashboard)
export async function POST(req: NextRequest) {
    if (!(await verifyRole(req, ["admin"]))) {
        return Unauthorized();
    }

    const body = await req.json();
    const validation = CreateUserRequest.safeParse(body);
    if (!validation.success) {
        return BadRequest({
            message: "Validation error",
            errors: validation.error.issues,
        });
    }

    const { username, email, password, name, role, birthday, gender, phone } =
        validation.data;

    const existing = await prisma.users.findFirst({
        where: { OR: [{ username }, { email }] },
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

    try {
        const user = await prisma.users.create({
            data: {
                username,
                email,
                password: await bcrypt.hash(password, 10),
                name: name ?? "",
                role,
                birthday,
                gender,
                phone: phone ?? "",
                dateCreated: new Date(),
                lastAccess: new Date(),
            },
            select: userSelect,
        });

        return NextResponse.json({ user }, { status: 201 });
    } catch (error) {
        console.error("Error creating user:", error);
        return InternalServerError({ message: "Failed to create user" });
    }
}

export const GET = withAccess(
    { roles: ["admin", "editor"], permission: "users:read" },
    handleGet,
);
