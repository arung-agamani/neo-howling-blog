"use client";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from "@/components/ui/dialog";
import { MediaLibrary } from "@/components/admin/media/MediaLibrary";
import type { MediaItem, MediaType } from "@/types/media";

/**
 * Only images can be inserted. Video and audio need their own upload and
 * presentation handling, so they are browsable here but not insertable.
 */
const INSERTABLE_TYPES: MediaType[] = ["Image"];

interface EditorMediaBrowserProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Insert the chosen image into the post body; the dialog closes after. */
    onInsertImage: (item: MediaItem) => void;
}

/** Media library in a dialog, opened from the editor's top bar. */
export function EditorMediaBrowser({
    open,
    onOpenChange,
    onInsertImage,
}: EditorMediaBrowserProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="h-[90vh] max-w-6xl gap-0 overflow-hidden p-0">
                <DialogTitle className="sr-only">Media library</DialogTitle>
                <DialogDescription className="sr-only">
                    Browse media and insert an image into the post.
                </DialogDescription>
                {/* Unmount when closed so the library refetches fresh state. */}
                {open && (
                    <MediaLibrary
                        selectionMode="single"
                        selectLabel="Insert into post"
                        selectableTypes={INSERTABLE_TYPES}
                        onSelect={(item) => {
                            onInsertImage(item);
                            onOpenChange(false);
                        }}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

export default EditorMediaBrowser;
