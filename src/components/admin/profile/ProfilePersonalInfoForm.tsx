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
import { Textarea } from "@/components/ui/textarea";
import { useUpdateProfile, type CurrentUser } from "@/hooks/api/useAuth";
import { useToast } from "@/hooks/use-toast";
import {
    profileUpdateSchema,
    toProfileUpdate,
    type PersonalInfoValues,
} from "@/lib/profileForm";
import { ProfileFormField } from "./ProfileFormField";

const SELECT_CLASS =
    "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring md:text-sm";

function valuesFrom(user: CurrentUser): PersonalInfoValues {
    return {
        name: user.name ?? "",
        gender:
            user.gender === "male" || user.gender === "female"
                ? user.gender
                : "",
        birthday: user.birthday?.slice(0, 10) ?? "",
        phone: user.phone ?? "",
        bio: user.bio ?? "",
    };
}

export function ProfilePersonalInfoForm({ user }: { user: CurrentUser }) {
    const { toast } = useToast();
    const updateProfile = useUpdateProfile();
    const form = useForm<PersonalInfoValues>({
        defaultValues: valuesFrom(user),
    });
    const { errors, isDirty } = form.formState;

    const submit = async (values: PersonalInfoValues) => {
        const update = toProfileUpdate(values);
        const validation = profileUpdateSchema.safeParse(update);
        if (!validation.success) {
            for (const issue of validation.error.issues) {
                const field = issue.path[0] as keyof PersonalInfoValues;
                form.setError(field, { type: "validate", message: issue.message });
            }
            return;
        }

        try {
            const saved = await updateProfile.mutateAsync(validation.data);
            // Re-baseline on what the server stored (values are trimmed).
            form.reset(valuesFrom(saved));
            toast({ title: "Profile updated" });
        } catch (error) {
            toast({
                title: "Could not update profile",
                description:
                    error instanceof Error ? error.message : "Unknown error",
                variant: "destructive",
            });
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Personal information</CardTitle>
                <CardDescription>
                    Username, email and role are managed by an administrator.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form
                    onSubmit={form.handleSubmit(submit)}
                    className="space-y-5"
                    noValidate
                >
                    <div className="grid gap-4 md:grid-cols-2">
                        <ProfileFormField
                            id="profile-name"
                            label="Display name"
                            error={errors.name?.message}
                        >
                            <Input
                                id="profile-name"
                                autoComplete="name"
                                {...form.register("name")}
                            />
                        </ProfileFormField>

                        <ProfileFormField
                            id="profile-phone"
                            label="Phone"
                            error={errors.phone?.message}
                        >
                            <Input
                                id="profile-phone"
                                type="tel"
                                autoComplete="tel"
                                {...form.register("phone")}
                            />
                        </ProfileFormField>

                        <ProfileFormField
                            id="profile-birthday"
                            label="Birthday"
                            error={errors.birthday?.message}
                        >
                            <Input
                                id="profile-birthday"
                                type="date"
                                {...form.register("birthday")}
                            />
                        </ProfileFormField>

                        <ProfileFormField
                            id="profile-gender"
                            label="Gender"
                            error={errors.gender?.message}
                        >
                            <select
                                id="profile-gender"
                                className={SELECT_CLASS}
                                {...form.register("gender")}
                            >
                                <option value="">Not specified</option>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                            </select>
                        </ProfileFormField>
                    </div>

                    <ProfileFormField
                        id="profile-bio"
                        label="Bio"
                        error={errors.bio?.message}
                    >
                        <Textarea
                            id="profile-bio"
                            rows={4}
                            {...form.register("bio")}
                        />
                    </ProfileFormField>

                    <div className="flex justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={!isDirty || updateProfile.isPending}
                            onClick={() => form.reset(valuesFrom(user))}
                        >
                            Reset
                        </Button>
                        <Button
                            type="submit"
                            disabled={!isDirty || updateProfile.isPending}
                        >
                            {updateProfile.isPending ? "Saving..." : "Save changes"}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
