import React, { useState } from "react";
import { Button } from "@/components/ui/button";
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
import { EyeOff, Send, Trash2, Undo2 } from "lucide-react";
import type { BulkPostAction } from "./types";

type ConfirmedAction = Extract<BulkPostAction, "trash" | "purge">;

const CONFIRM_COPY: Record<ConfirmedAction, { title: string; body: string }> = {
    trash: {
        title: "Move to trash",
        body: "They are removed from the public site but can be restored from the Trash filter.",
    },
    purge: {
        title: "Delete permanently",
        body: "This cannot be undone.",
    },
};

interface PostsBulkBarProps {
    count: number;
    inTrash: boolean;
    busy: boolean;
    onAction: (action: BulkPostAction) => void;
}

export default function PostsBulkBar({
    count,
    inTrash,
    busy,
    onAction,
}: PostsBulkBarProps) {
    const [confirming, setConfirming] = useState<ConfirmedAction | null>(null);
    const noun = `${count} post${count === 1 ? "" : "s"}`;

    return (
        <>
            {inTrash ? (
                <>
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => onAction("restore")}
                    >
                        <Undo2 className="mr-1.5 h-4 w-4" />
                        Restore
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive hover:text-destructive"
                        disabled={busy}
                        onClick={() => setConfirming("purge")}
                    >
                        <Trash2 className="mr-1.5 h-4 w-4" />
                        Delete permanently
                    </Button>
                </>
            ) : (
                <>
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => onAction("publish")}
                    >
                        <Send className="mr-1.5 h-4 w-4" />
                        Publish
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => onAction("unpublish")}
                    >
                        <EyeOff className="mr-1.5 h-4 w-4" />
                        Unpublish
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive hover:text-destructive"
                        disabled={busy}
                        onClick={() => setConfirming("trash")}
                    >
                        <Trash2 className="mr-1.5 h-4 w-4" />
                        Move to trash
                    </Button>
                </>
            )}

            <AlertDialog
                open={confirming !== null}
                onOpenChange={(open) => {
                    if (!open) setConfirming(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {confirming && CONFIRM_COPY[confirming].title}{" "}
                            {noun}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {confirming && CONFIRM_COPY[confirming].body}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => {
                                if (confirming) onAction(confirming);
                                setConfirming(null);
                            }}
                        >
                            Confirm
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
