"use client";

import React from "react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Tag } from "@/types";

interface DeleteTagDialogProps {
    /** Tags pending deletion; the dialog is open while non-empty. */
    tags: Tag[];
    isDeleting: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export default function DeleteTagDialog({
    tags,
    isDeleting,
    onConfirm,
    onCancel,
}: DeleteTagDialogProps) {
    const postCount = tags.reduce((sum, tag) => sum + tag.count, 0);
    const title =
        tags.length === 1
            ? `Delete “${tags[0].name}”?`
            : `Delete ${tags.length} tags?`;

    return (
        <AlertDialog
            open={tags.length > 0}
            onOpenChange={(open) => {
                if (!open && !isDeleting) onCancel();
            }}
        >
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {postCount > 0
                            ? `The tag will be removed from ${postCount} post${postCount === 1 ? "" : "s"}. `
                            : ""}
                        This cannot be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isDeleting}>
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        disabled={isDeleting}
                        onClick={(event) => {
                            // Keep the dialog open until the request settles.
                            event.preventDefault();
                            onConfirm();
                        }}
                    >
                        {isDeleting ? "Deleting…" : "Delete"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
