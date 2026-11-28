"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    ArrowLeft,
    Calendar,
    Clock,
    Mail,
    Pencil,
    Phone,
    Trash2,
    User as UserIcon,
} from "lucide-react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrentUser } from "@/hooks/api/useAuth";
import { useDeleteUser, type User } from "@/hooks/api/useUsers";
import { useToast } from "@/hooks/use-toast";
import {
    capitalizeRole,
    formatDate,
    formatPhoneNumber,
    getGenderDisplayText,
    getDisplayName,
    getRoleBadgeVariant,
} from "./utils";

function DetailRow({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
}) {
    return (
        <div className="flex items-start gap-3">
            <div className="mt-0.5 text-muted-foreground">{icon}</div>
            <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    {label}
                </p>
                <p className="text-sm">{value}</p>
            </div>
        </div>
    );
}

export default function UserDetail({ user }: { user: User }) {
    const router = useRouter();
    const { toast } = useToast();
    const { data: currentUser } = useCurrentUser();
    const deleteMutation = useDeleteUser();
    const [confirmOpen, setConfirmOpen] = useState(false);

    const isAdmin = currentUser?.role === "admin";
    const isSelf = currentUser?.id === user.id;

    const handleDelete = async () => {
        try {
            await deleteMutation.mutateAsync(user.id);
            toast({
                title: "User deleted",
                description: `@${user.username} has been removed`,
            });
            router.push("/admin/main/users");
        } catch (error) {
            toast({
                title: "Could not delete user",
                description:
                    error instanceof Error ? error.message : "Unknown error",
                variant: "destructive",
            });
        } finally {
            setConfirmOpen(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
                <Button asChild variant="ghost" size="sm">
                    <Link href="/admin/main/users">
                        <ArrowLeft className="mr-1 h-4 w-4" />
                        All users
                    </Link>
                </Button>
                <div className="ml-auto flex gap-2">
                    {isAdmin && (
                        <Button asChild variant="outline" size="sm">
                            <Link href={`/admin/main/users/${user.id}/edit`}>
                                <Pencil className="mr-1 h-4 w-4" />
                                Edit
                            </Link>
                        </Button>
                    )}
                    {isAdmin && !isSelf && (
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setConfirmOpen(true)}
                        >
                            <Trash2 className="mr-1 h-4 w-4" />
                            Delete
                        </Button>
                    )}
                </div>
            </div>

            <Card>
                <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-2xl font-semibold text-white">
                        {getDisplayName(user).charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-2xl font-bold">
                                {getDisplayName(user)}
                            </h1>
                            <Badge variant={getRoleBadgeVariant(user.role)}>
                                {capitalizeRole(user.role)}
                            </Badge>
                            {isSelf && (
                                <Badge variant="outline">You</Badge>
                            )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                            @{user.username}
                        </p>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Account details</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    <DetailRow
                        icon={<Mail className="h-4 w-4" />}
                        label="Email"
                        value={user.email || "Not provided"}
                    />
                    <DetailRow
                        icon={<Phone className="h-4 w-4" />}
                        label="Phone"
                        value={formatPhoneNumber(user.phone)}
                    />
                    <DetailRow
                        icon={<Calendar className="h-4 w-4" />}
                        label="Birthday"
                        value={formatDate(user.birthday)}
                    />
                    <DetailRow
                        icon={<UserIcon className="h-4 w-4" />}
                        label="Gender"
                        value={getGenderDisplayText(user.gender)}
                    />
                    <DetailRow
                        icon={<Calendar className="h-4 w-4" />}
                        label="Joined"
                        value={formatDate(user.dateCreated)}
                    />
                    <DetailRow
                        icon={<Clock className="h-4 w-4" />}
                        label="Last access"
                        value={formatDate(user.lastAccess)}
                    />
                </CardContent>
            </Card>

            {user.bio && (
                <Card>
                    <CardHeader>
                        <CardTitle>Bio</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="whitespace-pre-wrap text-sm">
                            {user.bio}
                        </p>
                    </CardContent>
                </Card>
            )}

            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete @{user.username}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            This permanently removes the account and cannot be
                            undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            disabled={deleteMutation.isPending}
                        >
                            {deleteMutation.isPending
                                ? "Deleting..."
                                : "Delete user"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
