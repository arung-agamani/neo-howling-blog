"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { isAlpha } from "validator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
    useCreateUser,
    useUpdateUser,
    type User,
} from "@/hooks/api/useUsers";
import type { UserRole } from "./types";

const ROLE_OPTIONS = ["admin", "editor", "user", "guest"] as const;

const passwordRules = z
    .string()
    .min(8, "Minimum length is 8 characters")
    .max(32, "Maximum length is 32 characters")
    .regex(
        /^[A-Za-z0-9@]+$/,
        "Password should only be alphanumeric and the @ symbol",
    );

const profileFields = {
    name: z.string().optional(),
    role: z.enum(ROLE_OPTIONS),
    gender: z.union([z.literal(""), z.enum(["male", "female"])]),
    birthday: z.string().optional(),
    phone: z.string().optional(),
    bio: z.string().optional(),
};

const createSchema = z
    .object({
        username: z
            .string()
            .min(6, "Minimum length is 6 characters")
            .max(32, "Maximum length is 32 characters")
            .refine(
                (value) => isAlpha(value),
                "Username should only be alphabet",
            ),
        email: z.string().email("Enter a valid email address"),
        ...profileFields,
        password: passwordRules,
        confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: "Passwords don't match",
        path: ["confirmPassword"],
    });

const editSchema = z
    .object({
        ...profileFields,
        password: z.union([z.literal(""), passwordRules]),
        confirmPassword: z.string().optional(),
    })
    .refine((data) => !data.password || data.password === data.confirmPassword, {
        message: "Passwords don't match",
        path: ["confirmPassword"],
    });

interface FormValues {
    username: string;
    email: string;
    name: string;
    role: UserRole;
    gender: "" | "male" | "female";
    birthday: string;
    phone: string;
    bio: string;
    password: string;
    confirmPassword: string;
}

type UserFormProps =
    | { mode: "create"; user?: never }
    | { mode: "edit"; user: User };

function FormField({
    id,
    label,
    error,
    hint,
    children,
}: {
    id: string;
    label: string;
    error?: string;
    hint?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-2">
            <Label htmlFor={id}>{label}</Label>
            {children}
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}

export function UserForm(props: UserFormProps) {
    const existing = props.mode === "edit" ? props.user : undefined;
    const router = useRouter();
    const { toast } = useToast();
    const createMutation = useCreateUser();
    const updateMutation = useUpdateUser();
    const isEdit = props.mode === "edit";
    const isSaving = createMutation.isPending || updateMutation.isPending;

    const initialRole = ROLE_OPTIONS.includes(
        existing?.role as (typeof ROLE_OPTIONS)[number],
    )
        ? (existing?.role as UserRole)
        : "user";

    const form = useForm<FormValues>({
        defaultValues: {
            username: existing?.username ?? "",
            email: existing?.email ?? "",
            name: existing?.name ?? "",
            role: initialRole,
            gender:
                existing?.gender === "male" || existing?.gender === "female"
                    ? existing.gender
                    : "",
            birthday: existing?.birthday?.slice(0, 10) ?? "",
            phone: existing?.phone ?? "",
            bio: existing?.bio ?? "",
            password: "",
            confirmPassword: "",
        },
    });

    const submit = async (values: FormValues) => {
        const validation = (isEdit ? editSchema : createSchema).safeParse(
            values,
        );
        if (!validation.success) {
            const reported = new Set<string>();
            for (const issue of validation.error.issues) {
                const field = issue.path[0] as keyof FormValues;
                if (reported.has(field)) continue;
                reported.add(field);
                form.setError(field, {
                    type: "validate",
                    message: issue.message,
                });
            }
            return;
        }

        try {
            if (props.mode === "create") {
                const user = await createMutation.mutateAsync({
                    username: values.username.trim(),
                    email: values.email.trim(),
                    password: values.password,
                    confirmPassword: values.confirmPassword,
                    name: values.name.trim() || undefined,
                    role: values.role,
                    birthday: values.birthday || undefined,
                    gender: values.gender || undefined,
                    phone: values.phone.trim() || undefined,
                });
                toast({
                    title: "User created",
                    description: `@${user.username} can now sign in`,
                });
                router.push(`/admin/main/users/${user.id}`);
                return;
            }

            const user = await updateMutation.mutateAsync({
                id: props.user.id,
                name: values.name.trim(),
                role: values.role,
                birthday: values.birthday || undefined,
                gender: values.gender || undefined,
                phone: values.phone.trim(),
                bio: values.bio.trim(),
                password: values.password || undefined,
            });
            toast({
                title: "User updated",
                description: `Changes to @${user.username} saved`,
            });
            router.push(`/admin/main/users/${user.id}`);
        } catch (error) {
            toast({
                title: isEdit ? "Could not update user" : "Could not create user",
                description:
                    error instanceof Error ? error.message : "Unknown error",
                variant: "destructive",
            });
        }
    };

    const cancelHref = isEdit
        ? `/admin/main/users/${props.user.id}`
        : "/admin/main/users";

    return (
        <Card>
            <CardHeader>
                <CardTitle>{isEdit ? "Edit user" : "Create user"}</CardTitle>
                <CardDescription>
                    {isEdit
                        ? "Update the account details, role, or password. Username and email are fixed."
                        : "Create a dashboard account. The user can sign in with these credentials immediately."}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form
                    onSubmit={form.handleSubmit(submit)}
                    className="space-y-5"
                    noValidate
                >
                    <div className="grid gap-4 md:grid-cols-2">
                        <FormField
                            id="user-username"
                            label="Username"
                            error={form.formState.errors.username?.message}
                            hint={
                                isEdit
                                    ? "Usernames are not editable"
                                    : "Letters only, 6-32 characters"
                            }
                        >
                            <Input
                                id="user-username"
                                autoComplete="off"
                                disabled={isEdit}
                                {...(isEdit
                                    ? { defaultValue: existing?.username }
                                    : form.register("username"))}
                            />
                        </FormField>

                        <FormField
                            id="user-email"
                            label="Email"
                            error={form.formState.errors.email?.message}
                            hint={isEdit ? "Emails are not editable" : undefined}
                        >
                            <Input
                                id="user-email"
                                type="email"
                                autoComplete="off"
                                disabled={isEdit}
                                {...(isEdit
                                    ? { defaultValue: existing?.email }
                                    : form.register("email"))}
                            />
                        </FormField>

                        <FormField
                            id="user-name"
                            label="Display name"
                            error={form.formState.errors.name?.message}
                        >
                            <Input
                                id="user-name"
                                autoComplete="off"
                                {...form.register("name")}
                            />
                        </FormField>

                        <FormField
                            id="user-role"
                            label="Role"
                            error={form.formState.errors.role?.message}
                        >
                            <select
                                id="user-role"
                                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring md:text-sm"
                                {...form.register("role")}
                            >
                                {ROLE_OPTIONS.map((role) => (
                                    <option key={role} value={role}>
                                        {role.charAt(0).toUpperCase() +
                                            role.slice(1)}
                                    </option>
                                ))}
                            </select>
                        </FormField>

                        <FormField
                            id="user-birthday"
                            label="Birthday"
                            error={form.formState.errors.birthday?.message}
                        >
                            <Input
                                id="user-birthday"
                                type="date"
                                {...form.register("birthday")}
                            />
                        </FormField>

                        <FormField
                            id="user-gender"
                            label="Gender"
                            error={form.formState.errors.gender?.message}
                        >
                            <select
                                id="user-gender"
                                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring md:text-sm"
                                {...form.register("gender")}
                            >
                                <option value="">Not specified</option>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                            </select>
                        </FormField>

                        <FormField
                            id="user-phone"
                            label="Phone"
                            error={form.formState.errors.phone?.message}
                        >
                            <Input
                                id="user-phone"
                                autoComplete="off"
                                {...form.register("phone")}
                            />
                        </FormField>

                        <FormField
                            id="user-password"
                            label={isEdit ? "New password" : "Password"}
                            error={form.formState.errors.password?.message}
                            hint={
                                isEdit
                                    ? "Leave blank to keep the current password"
                                    : "8-32 characters, letters, numbers and @"
                            }
                        >
                            <Input
                                id="user-password"
                                type="password"
                                autoComplete="new-password"
                                {...form.register("password")}
                            />
                        </FormField>

                        <FormField
                            id="user-confirm-password"
                            label="Confirm password"
                            error={
                                form.formState.errors.confirmPassword?.message
                            }
                        >
                            <Input
                                id="user-confirm-password"
                                type="password"
                                autoComplete="new-password"
                                {...form.register("confirmPassword")}
                            />
                        </FormField>
                    </div>

                    <FormField
                        id="user-bio"
                        label="Bio"
                        error={form.formState.errors.bio?.message}
                    >
                        <Textarea
                            id="user-bio"
                            rows={3}
                            {...form.register("bio")}
                        />
                    </FormField>

                    <div className="flex items-center justify-end gap-2">
                        <Button asChild variant="outline">
                            <Link href={cancelHref}>Cancel</Link>
                        </Button>
                        <Button type="submit" disabled={isSaving}>
                            {isSaving
                                ? "Saving..."
                                : isEdit
                                  ? "Save changes"
                                  : "Create user"}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
