"use client";

import { useEffect, useState } from "react";
import { Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface EditorBannerFieldProps {
    bannerUrl: string;
    /** Lighter image to preview instead of `bannerUrl`, when known. */
    previewUrl?: string;
    onChange: (value: string) => void;
    onChooseFromLibrary: () => void;
}

export function EditorBannerField({
    bannerUrl,
    previewUrl,
    onChange,
    onChooseFromLibrary,
}: EditorBannerFieldProps) {
    const [previewFailed, setPreviewFailed] = useState(false);

    // A different URL deserves a fresh attempt at loading the preview.
    useEffect(() => {
        setPreviewFailed(false);
    }, [bannerUrl]);

    return (
        <div className="space-y-2">
            <Label htmlFor="settings-banner">Banner image URL</Label>
            <Input
                id="settings-banner"
                value={bannerUrl}
                onChange={(event) => onChange(event.target.value)}
                placeholder="https://cdn.howlingmoon.dev/…"
            />
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onChooseFromLibrary}
            >
                <ImageIcon className="mr-1 h-4 w-4" />
                Choose from media library
            </Button>
            {bannerUrl.trim() && !previewFailed ? (
                <img
                    key={previewUrl ?? bannerUrl}
                    src={previewUrl ?? bannerUrl}
                    alt="Banner preview"
                    onError={() => setPreviewFailed(true)}
                    className="mt-2 aspect-[2/1] w-full rounded-md border object-cover"
                />
            ) : (
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <ImageIcon className="h-3.5 w-3.5" />
                    {previewFailed
                        ? "That image could not be loaded."
                        : "Shown at the top of the post and in link previews."}
                </p>
            )}
        </div>
    );
}

export default EditorBannerField;
