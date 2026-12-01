"use client";

import React from "react";
import { Trash2 } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useUpdateTag } from "@/hooks/api/useTags";
import type { Tag, UpdateTagPayload } from "@/types";
import TagForm, { type TagFormValues } from "./TagForm";

interface EditTagDialogProps {
    tag: Tag | null;
    onOpenChange: (open: boolean) => void;
    onRequestDelete: (tag: Tag) => void;
    /** Called with the new name after a rename so callers can follow it. */
    onRenamed?: (newName: string) => void;
}

function sameAliases(a: string[], b: string[]) {
    return a.length === b.length && a.every((alias) => b.includes(alias));
}

export default function EditTagDialog({
    tag,
    onOpenChange,
    onRequestDelete,
    onRenamed,
}: EditTagDialogProps) {
    const { toast } = useToast();
    const updateTag = useUpdateTag();

    const handleSubmit = async (values: TagFormValues) => {
        if (!tag) return;

        const payload: UpdateTagPayload = {};
        if (values.name !== tag.name) payload.name = values.name;
        if (values.description !== (tag.description ?? "")) {
            payload.description = values.description || null;
        }
        if (values.color !== (tag.color ?? "")) {
            payload.color = values.color || null;
        }
        if (!sameAliases(values.aliases, tag.aliases ?? [])) {
            payload.aliases = values.aliases;
        }

        if (Object.keys(payload).length === 0) {
            onOpenChange(false);
            return;
        }

        const result = await updateTag.mutateAsync({
            name: tag.name,
            payload,
        });
        toast({ title: "Tag updated", description: result.message });
        onOpenChange(false);
        if (payload.name) onRenamed?.(payload.name);
    };

    return (
        <Dialog open={tag !== null} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>Edit tag</DialogTitle>
                    <DialogDescription>
                        {tag
                            ? `Used by ${tag.count} post${tag.count === 1 ? "" : "s"}.`
                            : ""}
                    </DialogDescription>
                </DialogHeader>
                {tag && (
                    <TagForm
                        key={tag.id}
                        tag={tag}
                        submitLabel="Save changes"
                        onSubmit={handleSubmit}
                        onCancel={() => onOpenChange(false)}
                        footerStart={
                            <Button
                                type="button"
                                variant="ghost"
                                className="text-destructive hover:text-destructive"
                                onClick={() => onRequestDelete(tag)}
                            >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                            </Button>
                        }
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}
