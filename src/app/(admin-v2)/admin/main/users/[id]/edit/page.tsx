"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { UserForm } from "@/components/admin/users/UserForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useUser } from "@/hooks/api/useUsers";

export default function EditUserPage() {
    const params = useParams<{ id: string }>();
    const id = params.id;
    const { data: user, isLoading, error } = useUser(id);

    if (isLoading) {
        return (
            <div className="flex-1 p-6">
                <div className="mx-auto max-w-3xl space-y-4">
                    <Skeleton className="h-9 w-40" />
                    <Skeleton className="h-96 w-full" />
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
                                : "This user could not be found."}
                        </p>
                        <Button asChild variant="outline" size="sm">
                            <Link href="/admin/main/users">
                                Back to users
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="flex-1 p-6">
            <div className="mx-auto max-w-3xl">
                <UserForm mode="edit" user={user} />
            </div>
        </div>
    );
}
