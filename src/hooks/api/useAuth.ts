import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { signOut } from "next-auth/react";
import { HTTPError } from "ky";
import adminApi, { get, patch } from "@/lib/ky/client";
import type { PasswordChangeValues, ProfileUpdate } from "@/lib/profileForm";

export interface CurrentUser {
    id: string;
    username: string;
    name?: string;
    role: string;
    birthday?: string;
    gender?: string;
    phone?: string;
    email?: string;
    avatarUrl?: string;
    bio?: string;
    dateCreated?: string;
    lastAccess?: string;
}

export interface AuthResponse {
    user: CurrentUser;
}

// Query key factory for auth
export const authKeys = {
    all: ["auth"] as const,
    me: () => [...authKeys.all, "me"] as const,
};

// Fetch current user function
const fetchCurrentUser = async (): Promise<CurrentUser> => {
    const response = await get<AuthResponse>("auth/me");
    return response.user;
};

// Logout function
const logout = async (): Promise<void> => {
    await signOut({ callbackUrl: "/admin" });
};

// React Query hook for fetching current user
export const useCurrentUser = () => {
    return useQuery({
        queryKey: authKeys.me(),
        queryFn: fetchCurrentUser,
        staleTime: 5 * 60 * 1000, // 5 minutes
        gcTime: 10 * 60 * 1000, // 10 minutes
        refetchOnWindowFocus: false,
        retry: (
            failureCount,
            error: Error & { response?: { status?: number } },
        ) => {
            // Don't retry on 401 errors (unauthorized)
            if (error?.response?.status === 401) {
                return false;
            }
            return failureCount < 3;
        },
    });
};

// Update the signed-in user's own profile (not the admin-only users API)
export const useUpdateProfile = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (update: ProfileUpdate): Promise<CurrentUser> => {
            const response = await patch<AuthResponse>("auth/me", update);
            return response.user;
        },
        onSuccess: (user) => {
            queryClient.setQueryData(authKeys.me(), user);
        },
    });
};

// The password route answers failures with `{ message }`; surface that text.
const changePassword = async (values: PasswordChangeValues): Promise<void> => {
    try {
        await adminApi.post("auth/password", { json: values });
    } catch (error) {
        if (error instanceof HTTPError) {
            const body = (await error.response.json().catch(() => null)) as {
                message?: string;
            } | null;
            throw new Error(body?.message ?? "Could not change the password");
        }
        throw error;
    }
};

export const useChangePassword = () =>
    useMutation({ mutationFn: changePassword });

// React Query mutation hook for logout
export const useLogout = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: logout,
        onSuccess: () => {
            // Clear all query cache on logout
            // queryClient.clear();
        },
        onError: (error) => {
            console.error("Failed to logout:", error);
        },
    });
};

// Hook for invalidating auth cache
export const useInvalidateAuth = () => {
    const queryClient = useQueryClient();

    return () => {
        queryClient.invalidateQueries({
            queryKey: authKeys.all,
        });
    };
};

// Hook to get display name with fallback
export const useDisplayName = () => {
    const { data: user } = useCurrentUser();

    return user?.name || user?.username || "User";
};

// Hook to check if user has specific role
export const useHasRole = (role: string | string[]) => {
    const { data: user } = useCurrentUser();

    if (!user) return false;

    if (Array.isArray(role)) {
        return role.includes(user.role);
    }

    return user.role === role;
};

// Hook to check if user is admin
export const useIsAdmin = () => {
    return useHasRole("admin");
};

// Hook to check if user can edit (admin or editor)
export const useCanEdit = () => {
    return useHasRole(["admin", "editor"]);
};
