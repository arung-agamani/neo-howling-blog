"use client";

import React from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useCreateTag } from "@/hooks/api/useTags";
import TagForm, { type TagFormValues } from "./TagForm";

interface CreateTagDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function CreateTagDialog({
    open,
    onOpenChange,
}: CreateTagDialogProps) {
    const { toast } = useToast();
    const createTag = useCreateTag();

    const handleSubmit = async (values: TagFormValues) => {
        await createTag.mutateAsync({
            name: values.name,
            description: values.description || undefined,
            color: values.color || undefined,
            aliases: values.aliases.length > 0 ? values.aliases : undefined,
        });
        toast({ title: "Tag created", description: values.name });
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>Create tag</DialogTitle>
                    <DialogDescription>
                        Tags are lowercase. Aliases cannot match an existing tag
                        or alias.
                    </DialogDescription>
                </DialogHeader>
                {/* Mounted only while open so the form resets on every open. */}
                <TagForm
                    submitLabel="Create tag"
                    onSubmit={handleSubmit}
                    onCancel={() => onOpenChange(false)}
                />
            </DialogContent>
        </Dialog>
    );
}
