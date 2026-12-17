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
import { useCreateApiKey, type CreatedApiKey } from "@/hooks/api/useApiKeys";
import ApiKeyForm, { type ApiKeyFormValues } from "./ApiKeyForm";

interface CreateApiKeyDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreated: (key: CreatedApiKey) => void;
}

export default function CreateApiKeyDialog({
    open,
    onOpenChange,
    onCreated,
}: CreateApiKeyDialogProps) {
    const { toast } = useToast();
    const create = useCreateApiKey();

    const handleSubmit = async (values: ApiKeyFormValues) => {
        try {
            const created = await create.mutateAsync({
                name: values.name,
                description: values.description || undefined,
                scopes: values.scopes,
                expiresAt: values.expiresAt ?? null,
            });
            onOpenChange(false);
            onCreated(created);
        } catch (error) {
            toast({
                title: "Failed to create API key",
                description:
                    error instanceof Error ? error.message : undefined,
                variant: "destructive",
            });
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Create API key</DialogTitle>
                    <DialogDescription>
                        Grant only the permissions the integration needs.
                    </DialogDescription>
                </DialogHeader>
                <ApiKeyForm
                    submitLabel="Create key"
                    isPending={create.isPending}
                    onSubmit={handleSubmit}
                    onCancel={() => onOpenChange(false)}
                />
            </DialogContent>
        </Dialog>
    );
}
