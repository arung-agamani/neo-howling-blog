"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LogOut, User, Crown, Edit, Eye, Users } from "lucide-react";
import { useCurrentUser, useLogout } from "@/hooks/api/useAuth";
import {
    capitalizeRole,
    getRoleBadgeVariant,
} from "@/components/admin/users/utils";
import { cn } from "@/utils/index";
import { ProfileAvatar } from "@/components/admin/profile/ProfileAvatar";

interface UserProfileProps {
    onLogout?: () => void;
    collapsed?: boolean;
}

export default function UserProfile({
    onLogout,
    collapsed = false,
}: UserProfileProps) {
    const { data: user, isLoading } = useCurrentUser();
    const logoutMutation = useLogout();

    const handleLogout = async () => {
        try {
            await logoutMutation.mutateAsync();
            onLogout?.();
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    const getRoleIcon = (role: string) => {
        switch (role.toLowerCase()) {
            case "admin":
                return <Crown className="w-3 h-3" />;
            case "editor":
                return <Edit className="w-3 h-3" />;
            case "user":
                return <Eye className="w-3 h-3" />;
            case "guest":
                return <Users className="w-3 h-3" />;
            default:
                return <User className="w-3 h-3" />;
        }
    };

    const getDisplayName = (
        user: { name?: string; username?: string } | null | undefined,
    ) => {
        return user?.name || user?.username || "User";
    };

    if (isLoading) {
        return (
            <div className="p-4 border-t bg-gray-50">
                {collapsed ? (
                    <div className="h-8 w-8 animate-pulse rounded-full bg-gray-200" />
                ) : (
                    <div className="animate-pulse">
                        <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                            <div className="flex-1">
                                <div className="h-3 bg-gray-200 rounded w-3/4 mb-1"></div>
                                <div className="h-2 bg-gray-200 rounded w-1/2"></div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    if (!user) {
        return (
            <div className="p-4 border-t bg-gray-50">
                {collapsed ? (
                    <Button
                        variant="outline"
                        size="icon"
                        className="w-full"
                        onClick={handleLogout}
                        aria-label="Sign in"
                        title="Sign in"
                    >
                        <LogOut className="w-3 h-3" />
                    </Button>
                ) : (
                    <div className="text-center">
                        <p className="text-sm text-muted-foreground mb-2">
                            Not logged in
                        </p>
                        <Button
                            variant="outline"
                            size="sm"
                            className="w-full"
                            onClick={handleLogout}
                        >
                            <LogOut className="w-3 h-3 mr-2" />
                            Sign In
                        </Button>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="p-4 border-t bg-gray-50/50">
            <Link
                href="/admin/main/profile"
                title="Your profile"
                aria-label="Your profile"
                className="mb-3 flex items-center gap-3 rounded-md transition-colors hover:bg-accent"
            >
                <ProfileAvatar
                    src={user.avatarUrl}
                    name={getDisplayName(user)}
                    className="h-8 w-8 text-sm"
                />
                <div
                    className={cn(
                        "flex-1 min-w-0 overflow-hidden transition-[max-width,opacity] duration-200 ease-out",
                        collapsed
                            ? "max-w-0 opacity-0"
                            : "max-w-[12rem] opacity-100",
                    )}
                >
                    <p className="text-sm font-medium text-gray-900 truncate">
                        {getDisplayName(user)}
                    </p>
                    <div className="flex items-center gap-1">
                        {getRoleIcon(user.role)}
                        <Badge
                            variant={getRoleBadgeVariant(user.role)}
                            className="text-xs"
                        >
                            {capitalizeRole(user.role)}
                        </Badge>
                    </div>
                </div>
            </Link>

            <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                onClick={handleLogout}
                disabled={logoutMutation.isPending}
                aria-label="Sign out"
                title={collapsed ? "Sign out" : undefined}
            >
                <LogOut className="w-3 h-3 shrink-0" />
                <span
                    className={cn(
                        "overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-200 ease-out",
                        collapsed
                            ? "max-w-0 opacity-0"
                            : "max-w-[8rem] opacity-100",
                    )}
                >
                    {logoutMutation.isPending ? "Signing out..." : "Sign Out"}
                </span>
            </Button>
        </div>
    );
}
