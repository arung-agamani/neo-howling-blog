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
import { useToast } from "@/hooks/use-toast";
import { useRevokeApiKey, type ApiKey } from "@/hooks/api/useApiKeys";

interface RevokeKeyDialogProps {
    apiKey: ApiKey | null;
    onOpenChange: (open: boolean) => void;
}

export default function RevokeKeyDialog({
    apiKey,
    onOpenChange,
}: RevokeKeyDialogProps) {
    const { toast } = useToast();
    const revoke = useRevokeApiKey();

    const handleRevoke = async (event: React.MouseEvent) => {
        event.preventDefault();
        if (!apiKey) return;
        try {
            await revoke.mutateAsync(apiKey.id);
            toast({ title: "API key revoked" });
            onOpenChange(false);
        } catch (error) {
            toast({
                title: "Failed to revoke API key",
                description:
                    error instanceof Error ? error.message : undefined,
                variant: "destructive",
            });
        }
    };

    return (
        <AlertDialog open={!!apiKey} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Revoke API key?</AlertDialogTitle>
                    <AlertDialogDescription>
                        &quot;{apiKey?.name}&quot; will stop working
                        immediately. Revocation is permanent and cannot be
                        undone; any integration using this key must be given a
                        new one.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={revoke.isPending}>
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleRevoke}
                        disabled={revoke.isPending}
                    >
                        {revoke.isPending ? "Revoking..." : "Revoke key"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
