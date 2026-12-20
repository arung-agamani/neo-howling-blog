"use client";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from "@/components/ui/dialog";
import { MediaLibrary } from "@/components/admin/media/MediaLibrary";
import type { EditorMediaType } from "@/components/editor/PostBodyEditor";
import type { MediaItem, MediaType } from "@/types/media";

/** Library types the post body can show, and the block each one becomes. */
const BLOCK_TYPE_BY_MEDIA: Partial<Record<MediaType, EditorMediaType>> = {
    Image: "image",
    Video: "video",
    Audio: "audio",
};
const INSERTABLE_TYPES = Object.keys(BLOCK_TYPE_BY_MEDIA) as MediaType[];

export interface EditorMediaInsert {
    type: EditorMediaType;
    url: string;
    /** Block name; an image's becomes its alt text in the published post. */
    name: string;
}

interface EditorMediaBrowserProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Insert the chosen item into the post body; the dialog closes after. */
    onInsert: (media: EditorMediaInsert) => void;
    /** Where focus goes once the dialog has closed (Radix default: trigger). */
    onCloseAutoFocus?: (event: Event) => void;
}

/**
 * Media library in a dialog, opened from the editor's top bar: the one place
 * to browse uploaded media and insert images, video, or audio into the post.
 */
export function EditorMediaBrowser({
    open,
    onOpenChange,
    onInsert,
    onCloseAutoFocus,
}: EditorMediaBrowserProps) {
    const insert = (item: MediaItem) => {
        const type = BLOCK_TYPE_BY_MEDIA[item.type];
        if (!type) return;
        onInsert({
            type,
            url: item.url,
            name:
                (type === "image" && item.altText?.trim()) || item.filename,
        });
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="h-[90vh] max-w-6xl gap-0 overflow-hidden p-0"
                onCloseAutoFocus={onCloseAutoFocus}
            >
                <DialogTitle className="sr-only">Media library</DialogTitle>
                <DialogDescription className="sr-only">
                    Browse media and insert an image, video, or audio file
                    into the post.
                </DialogDescription>
                {/* Unmount when closed so the library refetches fresh state. */}
                {open && (
                    <MediaLibrary
                        selectionMode="single"
                        selectLabel="Insert into post"
                        selectableTypes={INSERTABLE_TYPES}
                        onSelect={insert}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

export default EditorMediaBrowser;
