"use client";

import { MediaLibrary } from "@/components/admin/media/MediaLibrary";

export default function MediaLibraryPage() {
    return (
        <div className="h-[calc(100dvh-3.5rem)] overflow-hidden md:h-dvh">
            <MediaLibrary selectionMode="multiple" />
        </div>
    );
}
