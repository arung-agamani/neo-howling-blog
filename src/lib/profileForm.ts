import { z } from "zod";

export const AVATAR_URL_MESSAGE = "Enter a full image URL (https://…)";

function isEmptyOrHttpUrl(value: string): boolean {
    if (!value) return true;
    try {
        const { protocol } = new URL(value);
        return protocol === "http:" || protocol === "https:";
    } catch {
        return false;
    }
}

const avatarUrl = z
    .string()
    .trim()
    .max(2048, "That URL is too long")
    .refine(isEmptyOrHttpUrl, AVATAR_URL_MESSAGE);

/**
 * Body of `PATCH /api/v1/auth/me`: the fields a signed-in user may change on
 * their own account. Role, username and email are deliberately absent, and
 * unknown keys are rejected so they cannot be smuggled in.
 */
export const profileUpdateSchema = z
    .strictObject({
        name: z.string().trim().max(80, "Keep the name under 80 characters"),
        phone: z.string().trim().max(32, "Keep the phone under 32 characters"),
        bio: z.string().trim().max(500, "Keep the bio under 500 characters"),
        gender: z.enum(["male", "female"]).nullable(),
        birthday: z.iso.date("Enter a valid date").nullable(),
        avatarUrl,
    })
    .partial();

export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;

/** The personal-info form keeps every field as a string for its inputs. */
export interface PersonalInfoValues {
    name: string;
    gender: "" | "male" | "female";
    birthday: string;
    phone: string;
    bio: string;
}

export function toProfileUpdate(values: PersonalInfoValues): ProfileUpdate {
    return {
        name: values.name,
        phone: values.phone,
        bio: values.bio,
        gender: values.gender || null,
        birthday: values.birthday || null,
    };
}

export const avatarUrlSchema = avatarUrl;

const newPassword = z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(32, "Password must be at most 32 characters")
    .regex(
        /^[A-Za-z0-9@]+$/,
        "Password should only be alphanumeric and the @ symbol",
    );

/** Body of `POST /api/v1/auth/password`; the form and the route share it. */
export const passwordChangeSchema = z
    .object({
        currentPassword: z.string().min(1, "Current password is required"),
        newPassword,
        confirmNewPassword: z.string(),
    })
    .refine((data) => data.newPassword === data.confirmNewPassword, {
        message: "Passwords don't match",
        path: ["confirmNewPassword"],
    });

export type PasswordChangeValues = z.infer<typeof passwordChangeSchema>;
