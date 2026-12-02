"use client";

import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import GalleryConfigForm from "@/components/admin/gallery/GalleryConfigForm";
import { useGalleryConfig } from "@/hooks/api/useGalleryConfig";

export default function GallerySettings() {
    const { data, isLoading, error } = useGalleryConfig();

    if (isLoading) return <Skeleton className="h-96 w-full" />;
    if (!data) {
        return (
            <p className="text-sm text-red-600">
                {error?.message ?? "Failed to load gallery configuration"}
            </p>
        );
    }
    return <GalleryConfigForm config={data} />;
}
