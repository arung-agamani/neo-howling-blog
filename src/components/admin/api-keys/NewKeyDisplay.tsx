"use client";

import React, { useState } from "react";
import { AlertTriangle, Check, Copy, Download } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { hasPermission } from "@/lib/apiKeys/permissions";
import type { CreatedApiKey } from "@/hooks/api/useApiKeys";
import { downloadSxcu } from "./sxcuDownload";

interface NewKeyDisplayProps {
    created: CreatedApiKey | null;
    onClose: () => void;
}

export default function NewKeyDisplay({ created, onClose }: NewKeyDisplayProps) {
    const { toast } = useToast();
    const [copied, setCopied] = useState(false);

    const copyKey = async () => {
        if (!created) return;
        try {
            await navigator.clipboard.writeText(created.key);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            toast({
                title: "Copy failed",
                description: "Clipboard access was denied.",
                variant: "destructive",
            });
        }
    };

    return (
        <Dialog
            open={!!created}
            onOpenChange={(open) => {
                if (!open) {
                    setCopied(false);
                    onClose();
                }
            }}
        >
            <DialogContent className="max-w-xl">
                <DialogHeader>
                    <DialogTitle>API key created</DialogTitle>
                    <DialogDescription>
                        {created?.name}
                    </DialogDescription>
                </DialogHeader>
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Copy it now</AlertTitle>
                    <AlertDescription>
                        This key will not be shown again. Store it somewhere
                        safe; if you lose it, revoke it and create a new one.
                    </AlertDescription>
                </Alert>
                {created && (
                    <div className="flex items-center gap-2">
                        <code className="flex-1 break-all rounded-md border bg-muted p-2 text-sm">
                            {created.key}
                        </code>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label="Copy API key"
                            onClick={copyKey}
                        >
                            {copied ? (
                                <Check className="h-4 w-4" />
                            ) : (
                                <Copy className="h-4 w-4" />
                            )}
                        </Button>
                    </div>
                )}
                <DialogFooter className="gap-2 sm:justify-between">
                    {created && hasPermission(created.scopes, "sharex:upload") ? (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                downloadSxcu(created.name, created.key)
                            }
                        >
                            <Download className="mr-2 h-4 w-4" />
                            Download .sxcu
                        </Button>
                    ) : (
                        <span />
                    )}
                    <Button type="button" onClick={onClose}>
                        I&apos;ve saved it
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
