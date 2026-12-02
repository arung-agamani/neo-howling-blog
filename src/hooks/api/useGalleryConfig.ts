import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { get, post, put } from "@/lib/ky/client";
import {
    DEFAULT_GALLERY_CONFIG,
    GALLERY_CONFIG_KEY,
    GalleryConfigSchema,
    type GalleryConfig,
} from "@/types/GalleryConfig";
import type { Config } from "@/hooks/api/useConfig";

export const galleryConfigKey = ["gallery-config"] as const;

/** The stored gallery config, or the default when none was saved (or it is unreadable). */
export const useGalleryConfig = () =>
    useQuery({
        queryKey: galleryConfigKey,
        queryFn: async (): Promise<GalleryConfig> => {
            try {
                const res = await get<{ data: Config }>(
                    `config?key=${GALLERY_CONFIG_KEY}`,
                );
                const parsed = GalleryConfigSchema.safeParse(
                    JSON.parse(res.data.value),
                );
                return parsed.success ? parsed.data : DEFAULT_GALLERY_CONFIG;
            } catch (error) {
                // A missing key is the normal first-run state; anything else is a real failure.
                if (
                    error instanceof Error &&
                    "status" in error &&
                    error.status === 404
                ) {
                    return DEFAULT_GALLERY_CONFIG;
                }
                throw error;
            }
        },
        staleTime: 30 * 1000,
        refetchOnWindowFocus: false,
    });

export const useSaveGalleryConfig = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (config: GalleryConfig) => {
            await put("config", {
                key: GALLERY_CONFIG_KEY,
                value: JSON.stringify(config),
                type: "json",
                description: "Gallery page appearance configuration",
            });
            // The public gallery page is cached; refresh it.
            await post("revalidate", { paths: ["/gallery"] });
        },
        onSuccess: (_data, config) => {
            queryClient.setQueryData(galleryConfigKey, config);
        },
    });
};
