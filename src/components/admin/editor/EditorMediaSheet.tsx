"use client";

import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetTitle,
} from "@/components/ui/sheet";
import { MediaLibrary } from "@/components/admin/media/MediaLibrary";
import type { MediaItem, MediaType } from "@/types/media";

interface EditorMediaSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Called with the chosen item; the sheet closes afterwards. */
    onPick: (item: MediaItem) => void;
    selectLabel?: string;
    selectableTypes?: MediaType[];
}

export function EditorMediaSheet({
    open,
    onOpenChange,
    onPick,
    selectLabel,
    selectableTypes,
}: EditorMediaSheetProps) {
    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side="right"
                className="w-full gap-0 p-0 sm:max-w-5xl"
            >
                <SheetTitle className="sr-only">Choose media</SheetTitle>
                <SheetDescription className="sr-only">
                    Pick an item from the media library.
                </SheetDescription>
                {/* Unmount when closed so the library refetches fresh state. */}
                {open && (
                    <div className="h-full overflow-hidden">
                        <MediaLibrary
                            selectionMode="single"
                            selectLabel={selectLabel}
                            selectableTypes={selectableTypes}
                            onSelect={(item) => {
                                onPick(item);
                                onOpenChange(false);
                            }}
                        />
                    </div>
                )}
            </SheetContent>
        </Sheet>
    );
}

export default EditorMediaSheet;
