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
import { useUpdateApiKey, type ApiKey } from "@/hooks/api/useApiKeys";
import ApiKeyForm, { type ApiKeyFormValues } from "./ApiKeyForm";

interface EditApiKeyDialogProps {
    apiKey: ApiKey | null;
    onOpenChange: (open: boolean) => void;
}

export default function EditApiKeyDialog({
    apiKey,
    onOpenChange,
}: EditApiKeyDialogProps) {
    const { toast } = useToast();
    const update = useUpdateApiKey();

    const handleSubmit = async (values: ApiKeyFormValues) => {
        if (!apiKey) return;
        try {
            await update.mutateAsync({
                id: apiKey.id,
                name: values.name,
                description: values.description,
                scopes: values.scopes,
                ...(values.expiresAt !== undefined && {
                    expiresAt: values.expiresAt,
                }),
            });
            toast({ title: "API key updated" });
            onOpenChange(false);
        } catch (error) {
            toast({
                title: "Failed to update API key",
                description:
                    error instanceof Error ? error.message : undefined,
                variant: "destructive",
            });
        }
    };

    return (
        <Dialog open={!!apiKey} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Edit API key</DialogTitle>
                    <DialogDescription>
                        Changes apply to the existing key immediately; the key
                        value itself does not change.
                    </DialogDescription>
                </DialogHeader>
                {apiKey && (
                    <ApiKeyForm
                        key={apiKey.id}
                        editing
                        initial={{
                            name: apiKey.name,
                            description: apiKey.description ?? "",
                            scopes: apiKey.scopes,
                        }}
                        submitLabel="Save changes"
                        isPending={update.isPending}
                        onSubmit={handleSubmit}
                        onCancel={() => onOpenChange(false)}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}
