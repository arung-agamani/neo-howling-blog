import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HTTPError } from "ky";
import adminApi from "@/lib/ky/client";
import { postsKeys } from "@/hooks/api/usePosts";
import type {
    CreateTagPayload,
    MergeTagsPayload,
    MergeTagsPreview,
    MergeTagsResponse,
    TagSortBy,
    TagSortOrder,
    TagStatusFilter,
    TagsListResponse,
    TagWithDetails,
    UpdateTagPayload,
    Tag,
} from "@/types";

// The tag routes answer failures with `{ error }` (and sometimes `conflicts`).
// Surface that text instead of ky's generic "Request failed" message.
async function request<T>(call: () => Promise<Response>): Promise<T> {
    try {
        const response = await call();
        return (await response.json()) as T;
    } catch (error) {
        if (error instanceof HTTPError) {
            const body = (await error.response
                .json()
                .catch(() => null)) as {
                error?: string;
                conflicts?: string[];
            } | null;
            const conflicts = body?.conflicts?.length
                ? ` (${body.conflicts.join(", ")})`
                : "";
            throw new Error(
                body?.error
                    ? `${body.error}${conflicts}`
                    : `Request failed with status ${error.response.status}`,
            );
        }
        throw error;
    }
}

export interface TagsFilters {
    search?: string;
    status?: TagStatusFilter;
    sortBy?: TagSortBy;
    sortOrder?: TagSortOrder;
}

// The API paginates at 100 by default; the admin needs the whole set.
const TAGS_LIMIT = 1000;

export const tagsKeys = {
    all: ["tags"] as const,
    lists: () => [...tagsKeys.all, "list"] as const,
    list: (filters: TagsFilters) => [...tagsKeys.lists(), filters] as const,
    details: () => [...tagsKeys.all, "detail"] as const,
    detail: (name: string) => [...tagsKeys.details(), name] as const,
};

const encodeName = (name: string) => encodeURIComponent(name);

export const useTags = (filters: TagsFilters) =>
    useQuery({
        queryKey: tagsKeys.list(filters),
        queryFn: () => {
            const searchParams = new URLSearchParams({
                stats: "true",
                limit: String(TAGS_LIMIT),
                sortBy: filters.sortBy ?? "count",
                sortOrder: filters.sortOrder ?? "desc",
            });
            if (filters.search) searchParams.set("search", filters.search);
            if (filters.status && filters.status !== "all") {
                searchParams.set("status", filters.status);
            }
            return request<TagsListResponse>(() =>
                adminApi.get("tags", { searchParams }),
            );
        },
        placeholderData: (previous) => previous,
        staleTime: 30 * 1000,
        refetchOnWindowFocus: false,
    });

export interface TagPostSummary {
    id: string;
    title: string;
    description?: string | null;
    createdAt: string;
    publishedAt: string | null;
    updatedAt?: string | null;
    isPublished: boolean;
    tags: string[];
}

export type TagDetail = Omit<TagWithDetails, "posts"> & {
    posts: TagPostSummary[];
};

export const useTag = (name: string) =>
    useQuery({
        queryKey: tagsKeys.detail(name),
        queryFn: () =>
            request<TagDetail>(() => adminApi.get(`tags/${encodeName(name)}`)),
        enabled: !!name,
        staleTime: 30 * 1000,
        refetchOnWindowFocus: false,
        retry: false,
    });

// Renames, deletes and merges rewrite posts' tag arrays.
function useInvalidateTagData() {
    const queryClient = useQueryClient();
    return () => {
        queryClient.invalidateQueries({ queryKey: tagsKeys.all });
        queryClient.invalidateQueries({ queryKey: postsKeys.all });
    };
}

export const useCreateTag = () => {
    const invalidate = useInvalidateTagData();
    return useMutation({
        mutationFn: (payload: CreateTagPayload) =>
            request<Tag>(() => adminApi.post("tags", { json: payload })),
        onSuccess: invalidate,
    });
};

export const useUpdateTag = () => {
    const invalidate = useInvalidateTagData();
    return useMutation({
        mutationFn: ({
            name,
            payload,
        }: {
            name: string;
            payload: UpdateTagPayload;
        }) =>
            request<{ tag: Tag; message: string }>(() =>
                adminApi.put(`tags/${encodeName(name)}`, { json: payload }),
            ),
        onSuccess: invalidate,
    });
};

export const useDeleteTag = () => {
    const invalidate = useInvalidateTagData();
    return useMutation({
        mutationFn: (name: string) =>
            request<{ message: string; postsUpdated: number }>(() =>
                adminApi.delete(`tags/${encodeName(name)}`, {
                    searchParams: { removeFromPosts: "true" },
                }),
            ),
        onSuccess: invalidate,
    });
};

/** Deletes several tags; reports how many failed instead of stopping at the first. */
export const useDeleteTags = () => {
    const invalidate = useInvalidateTagData();
    return useMutation({
        mutationFn: async (names: string[]) => {
            const results = await Promise.allSettled(
                names.map((name) =>
                    request(() =>
                        adminApi.delete(`tags/${encodeName(name)}`, {
                            searchParams: { removeFromPosts: "true" },
                        }),
                    ),
                ),
            );
            const failed = names.filter(
                (_, i) => results[i].status === "rejected",
            );
            return { deleted: names.length - failed.length, failed };
        },
        onSettled: invalidate,
    });
};

export const useMergeTags = () => {
    const invalidate = useInvalidateTagData();
    return useMutation({
        mutationFn: (payload: MergeTagsPayload) =>
            request<MergeTagsResponse>(() =>
                adminApi.post("tags/merge", { json: payload }),
            ),
        onSuccess: invalidate,
    });
};

export const useMergePreview = (
    sourceTags: string[],
    targetTag: string,
    enabled: boolean,
) =>
    useQuery({
        queryKey: [...tagsKeys.all, "merge-preview", sourceTags, targetTag],
        queryFn: () =>
            request<MergeTagsPreview>(() =>
                adminApi.get("tags/merge", {
                    searchParams: {
                        sourceTags: sourceTags.join(","),
                        targetTag,
                    },
                }),
            ),
        enabled: enabled && sourceTags.length > 0 && targetTag.length > 0,
        staleTime: 0,
        gcTime: 0,
        retry: false,
    });

export const useReprocessTags = () => {
    const invalidate = useInvalidateTagData();
    return useMutation({
        mutationFn: () =>
            request<{ message?: string }>(() => adminApi.post("tags/process")),
        onSuccess: invalidate,
    });
};
