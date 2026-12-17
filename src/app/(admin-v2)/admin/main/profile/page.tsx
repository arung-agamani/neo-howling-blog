"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ProfileAccountDetails } from "@/components/admin/profile/ProfileAccountDetails";
import { ProfileAvatarCard } from "@/components/admin/profile/ProfileAvatarCard";
import { ProfilePasswordForm } from "@/components/admin/profile/ProfilePasswordForm";
import { ProfilePersonalInfoForm } from "@/components/admin/profile/ProfilePersonalInfoForm";
import { ProfileStats } from "@/components/admin/profile/ProfileStats";
import { useCurrentUser } from "@/hooks/api/useAuth";

export default function ProfilePage() {
    const { data: user, isLoading, error, refetch } = useCurrentUser();

    if (isLoading) {
        return (
            <div className="flex-1 p-6">
                <div className="mx-auto max-w-5xl space-y-4">
                    <Skeleton className="h-8 w-40" />
                    <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
                        <Skeleton className="h-96" />
                        <Skeleton className="h-96" />
                    </div>
                </div>
            </div>
        );
    }

    if (error || !user) {
        return (
            <div className="flex-1 p-6">
                <Card>
                    <CardContent className="space-y-4 p-6 text-center">
                        <p className="text-sm text-muted-foreground">
                            {error instanceof Error
                                ? error.message
                                : "Your profile could not be loaded."}
                        </p>
                        <div className="flex justify-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => refetch()}
                            >
                                Try again
                            </Button>
                            <Button asChild variant="outline" size="sm">
                                <Link href="/admin/main">Back to dashboard</Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="flex-1 p-6">
            <div className="mx-auto max-w-5xl space-y-6">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Profile</h1>
                    <p className="text-sm text-muted-foreground">
                        Your avatar, personal details and password.
                    </p>
                </div>

                <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr]">
                    <div className="space-y-6">
                        <ProfileAvatarCard user={user} />
                        <ProfileAccountDetails user={user} />
                        <ProfileStats />
                    </div>
                    <div className="space-y-6">
                        <ProfilePersonalInfoForm user={user} />
                        <ProfilePasswordForm />
                    </div>
                </div>
            </div>
        </div>
    );
}
