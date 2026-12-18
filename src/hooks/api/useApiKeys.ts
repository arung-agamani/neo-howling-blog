import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { get, post, patch, del } from "@/lib/ky/client";

export interface ApiKeyOwner {
    id: string;
    username: string;
}

export interface ApiKey {
    id: string;
    name: string;
    description: string | null;
    keyPrefix: string;
    scopes: string[];
    createdAt: string;
    lastUsedAt: string | null;
    expiresAt: string | null;
    usageCount: number;
    isActive: boolean;
    revokedAt: string | null;
    /** Present only in the admin "all keys" listing and detail. */
    user?: ApiKeyOwner;
}

export interface UsageLog {
    id: string;
    endpoint: string;
    method: string;
    statusCode: number;
    ipAddress: string | null;
    userAgent: string | null;
    timestamp: string;
}

export interface ApiKeyDetail extends ApiKey {
    usageLogs: UsageLog[];
}

export interface ApiKeyPagination {
    limit: number;
    hasMore: boolean;
    /** Pass as `cursor` to fetch the next (older) page of logs. */
    nextCursor: string | null;
}

export interface ApiKeyDetailResult {
    key: ApiKeyDetail;
    pagination: ApiKeyPagination;
}

export interface CreateApiKeyPayload {
    name: string;
    description?: string;
    scopes: string[];
    expiresAt?: string | null;
}

export interface UpdateApiKeyPayload {
    id: string;
    name?: string;
    description?: string;
    scopes?: string[];
    expiresAt?: string | null;
}

export type CreatedApiKey = ApiKey & { key: string };

export const API_KEY_LOG_PAGE_SIZE = 20;

export const apiKeysKeys = {
    all: ["api-keys"] as const,
    lists: () => [...apiKeysKeys.all, "list"] as const,
    list: (all: boolean) => [...apiKeysKeys.lists(), { all }] as const,
    details: () => [...apiKeysKeys.all, "detail"] as const,
    detail: (id: string, cursor: string | null) =>
        [...apiKeysKeys.details(), id, cursor] as const,
};

// The route answers failures with `{ message }`; surface that text instead of
// the generic status line.
async function withServerMessage<T>(request: Promise<T>): Promise<T> {
    try {
        return await request;
    } catch (error) {
        if (
            error instanceof Error &&
            "response" in error &&
            error.response instanceof Response
        ) {
            const body: unknown = await error.response
                .json()
                .catch(() => null);
            if (
                body &&
                typeof body === "object" &&
                "message" in body &&
                typeof body.message === "string"
            ) {
                throw new Error(body.message);
            }
        }
        throw error;
    }
}

export const useApiKeys = ({ all = false }: { all?: boolean } = {}) =>
    useQuery({
        queryKey: apiKeysKeys.list(all),
        queryFn: async (): Promise<ApiKey[]> => {
            const res = await get<{ data: ApiKey[] }>(
                all ? "api-keys?all=true" : "api-keys",
            );
            return res.data;
        },
    });

export const useApiKey = (id: string | null, cursor: string | null = null) =>
    useQuery({
        queryKey: apiKeysKeys.detail(id ?? "", cursor),
        enabled: !!id,
        queryFn: async (): Promise<ApiKeyDetailResult> => {
            const res = await get<{
                data: ApiKeyDetail;
                pagination: ApiKeyPagination;
            }>(
                `api-keys/${id}?limit=${API_KEY_LOG_PAGE_SIZE}${
                    cursor ? `&cursor=${cursor}` : ""
                }`,
            );
            return { key: res.data, pagination: res.pagination };
        },
        placeholderData: (previous) => previous,
    });

export const useCreateApiKey = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (
            payload: CreateApiKeyPayload,
        ): Promise<CreatedApiKey> => {
            const res = await withServerMessage(
                post<{ data: CreatedApiKey }>("api-keys", payload),
            );
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: apiKeysKeys.lists() });
        },
    });
};

export const useUpdateApiKey = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({
            id,
            ...payload
        }: UpdateApiKeyPayload): Promise<ApiKey> => {
            const res = await withServerMessage(
                patch<{ data: ApiKey }>(`api-keys/${id}`, payload),
            );
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: apiKeysKeys.all });
        },
    });
};

export const useRevokeApiKey = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string): Promise<void> => {
            await withServerMessage(
                del(`api-keys?id=${encodeURIComponent(id)}`),
            );
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: apiKeysKeys.all });
        },
    });
};
