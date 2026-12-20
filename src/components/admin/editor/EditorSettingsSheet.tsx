"use client";

import { useState } from "react";
import Link from "next/link";
import { Code } from "lucide-react";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { getPreviewUrl } from "@/lib/media/format";
import { EditorBannerField } from "./EditorBannerField";
import { EditorMediaSheet } from "./EditorMediaSheet";
import { EditorSlugField } from "./EditorSlugField";
import { EditorVisibilitySection } from "./EditorVisibilitySection";
import { V1_SNIPPET_EDITOR_PATH } from "./constants";

interface EditorSettingsSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    postId: string;
    title: string;
    slug: string;
    savedSlug: string;
    tags: string[];
    savedTags: string[];
    everPublished: boolean;
    bannerUrl: string;
    isPublished: boolean;
    isPublishing: boolean;
    onSlugChange: (value: string) => void;
    onBannerUrlChange: (value: string) => void;
    onUnpublish: () => void;
}

/** Post settings slide in from the right, out of the writing path. */
export function EditorSettingsSheet({
    open,
    onOpenChange,
    postId,
    title,
    slug,
    savedSlug,
    tags,
    savedTags,
    everPublished,
    bannerUrl,
    isPublished,
    isPublishing,
    onSlugChange,
    onBannerUrlChange,
    onUnpublish,
}: EditorSettingsSheetProps) {
    const [mediaOpen, setMediaOpen] = useState(false);
    // Library picks preview a medium variant; the saved banner stays the original.
    const [picked, setPicked] = useState<{ url: string; preview: string } | null>(
        null,
    );

    return (
        <>
            <Sheet open={open} onOpenChange={onOpenChange}>
                <SheetContent side="right" className="sm:max-w-md">
                    <SheetHeader>
                        <SheetTitle>Post settings</SheetTitle>
                        <SheetDescription>
                            These details appear in listings, previews, and
                            metadata. They are optional.
                        </SheetDescription>
                    </SheetHeader>

                    <div className="space-y-5">
                        <EditorSlugField
                            postId={postId}
                            title={title}
                            slug={slug}
                            savedSlug={savedSlug}
                            tags={tags}
                            savedTags={savedTags}
                            everPublished={everPublished}
                            onChange={onSlugChange}
                        />
                        <EditorBannerField
                            bannerUrl={bannerUrl}
                            previewUrl={
                                picked?.url === bannerUrl
                                    ? picked.preview
                                    : undefined
                            }
                            onChange={onBannerUrlChange}
                            onChooseFromLibrary={() => setMediaOpen(true)}
                        />
                        {isPublished && (
                            <EditorVisibilitySection
                                isPublishing={isPublishing}
                                onUnpublish={onUnpublish}
                            />
                        )}
                        <div className="border-t pt-4">
                            <Link
                                href={V1_SNIPPET_EDITOR_PATH}
                                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                            >
                                <Code className="h-3.5 w-3.5" />
                                Writing a code snippet instead?
                            </Link>
                        </div>
                    </div>
                </SheetContent>
            </Sheet>

            <EditorMediaSheet
                open={mediaOpen}
                onOpenChange={setMediaOpen}
                onPick={(item) => {
                    setPicked({ url: item.url, preview: getPreviewUrl(item) });
                    onBannerUrlChange(item.url);
                }}
            />
        </>
    );
}

export default EditorSettingsSheet;
