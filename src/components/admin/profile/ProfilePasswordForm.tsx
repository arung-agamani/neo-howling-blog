"use client";

import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useChangePassword } from "@/hooks/api/useAuth";
import { useToast } from "@/hooks/use-toast";
import {
    passwordChangeSchema,
    type PasswordChangeValues,
} from "@/lib/profileForm";
import { ProfileFormField } from "./ProfileFormField";

const EMPTY: PasswordChangeValues = {
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
};

export function ProfilePasswordForm() {
    const { toast } = useToast();
    const changePassword = useChangePassword();
    const form = useForm<PasswordChangeValues>({ defaultValues: EMPTY });
    const { errors } = form.formState;

    const submit = async (values: PasswordChangeValues) => {
        const validation = passwordChangeSchema.safeParse(values);
        if (!validation.success) {
            const reported = new Set<string>();
            for (const issue of validation.error.issues) {
                const field = issue.path[0] as keyof PasswordChangeValues;
                if (reported.has(field)) continue;
                reported.add(field);
                form.setError(field, { type: "validate", message: issue.message });
            }
            return;
        }

        try {
            await changePassword.mutateAsync(validation.data);
            form.reset(EMPTY);
            toast({ title: "Password changed" });
        } catch (error) {
            toast({
                title: "Could not change password",
                description:
                    error instanceof Error ? error.message : "Unknown error",
                variant: "destructive",
            });
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Password</CardTitle>
                <CardDescription>
                    Use 8-32 characters: letters, numbers and @.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form
                    onSubmit={form.handleSubmit(submit)}
                    className="space-y-4"
                    noValidate
                >
                    <ProfileFormField
                        id="profile-current-password"
                        label="Current password"
                        error={errors.currentPassword?.message}
                    >
                        <Input
                            id="profile-current-password"
                            type="password"
                            autoComplete="current-password"
                            {...form.register("currentPassword")}
                        />
                    </ProfileFormField>

                    <div className="grid gap-4 md:grid-cols-2">
                        <ProfileFormField
                            id="profile-new-password"
                            label="New password"
                            error={errors.newPassword?.message}
                        >
                            <Input
                                id="profile-new-password"
                                type="password"
                                autoComplete="new-password"
                                {...form.register("newPassword")}
                            />
                        </ProfileFormField>

                        <ProfileFormField
                            id="profile-confirm-password"
                            label="Confirm new password"
                            error={errors.confirmNewPassword?.message}
                        >
                            <Input
                                id="profile-confirm-password"
                                type="password"
                                autoComplete="new-password"
                                {...form.register("confirmNewPassword")}
                            />
                        </ProfileFormField>
                    </div>

                    <div className="flex justify-end">
                        <Button type="submit" disabled={changePassword.isPending}>
                            {changePassword.isPending
                                ? "Changing..."
                                : "Change password"}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
