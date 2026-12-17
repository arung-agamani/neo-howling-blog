import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { del, get, put } from "@/lib/ky/client";
import type { PostProcessingOperation } from "@/services/AssetService";

export type UploadProfileId = "editor" | "sharex";

export interface UploadConfig {
    enabled: boolean;
    folder: string;
    tags: string[];
    maxBytes: number;
    allowedMimeTypes: string[];
    postProcessings: PostProcessingOperation[];
}

export type UploadConfigSource = "db" | "default";

export interface UploadConfigData {
    config: UploadConfig;
    sources: Record<keyof UploadConfig, UploadConfigSource>;
    defaults: UploadConfig;
    uploadBasePath: string;
    limits: { maxBytes: number };
}

export interface UploadConfigResponse {
    success: boolean;
    data: UploadConfigData;
    message?: string;
}

export type UpdateUploadConfigInput = {
    [K in keyof UploadConfig]?: UploadConfig[K] | null;
};

const endpointFor = (profile: UploadProfileId) => `config/${profile}-upload`;

export const uploadConfigKeys = {
    all: ["upload-config"] as const,
    detail: (profile: UploadProfileId) =>
        [...uploadConfigKeys.all, profile, "detail"] as const,
};

/** Fetch the resolved upload configuration of a profile. */
export const useUploadConfig = (profile: UploadProfileId) =>
    useQuery({
        queryKey: uploadConfigKeys.detail(profile),
        queryFn: async () =>
            (await get<UploadConfigResponse>(endpointFor(profile))).data,
    });

/** Persist a partial override; omitted fields keep their current value. */
export const useUpdateUploadConfig = (profile: UploadProfileId) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input: UpdateUploadConfigInput) =>
            (await put<UploadConfigResponse>(endpointFor(profile), input)).data,
        onSuccess: (data) => {
            queryClient.setQueryData(uploadConfigKeys.detail(profile), data);
        },
    });
};

/** Clear stored overrides so defaults (env-overridable) apply again. */
export const useResetUploadConfig = (profile: UploadProfileId) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (field?: keyof UploadConfig) => {
            const url = field
                ? `${endpointFor(profile)}?field=${field}`
                : endpointFor(profile);
            return (await del<UploadConfigResponse>(url)).data;
        },
        onSuccess: (data) => {
            queryClient.setQueryData(uploadConfigKeys.detail(profile), data);
        },
    });
};
