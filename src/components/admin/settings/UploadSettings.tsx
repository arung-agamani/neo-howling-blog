"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
    useResetUploadConfig,
    useUpdateUploadConfig,
    useUploadConfig,
    type UploadProfileId,
} from "@/hooks/api/useUploadConfig";
import AcceptedFilesSection from "./upload/AcceptedFilesSection";
import DestinationSection from "./upload/DestinationSection";
import ProcessingSection from "./upload/ProcessingSection";
import ResetAllDialog from "./upload/ResetAllDialog";
import StatusSection from "./upload/StatusSection";
import UploadActionBar from "./upload/UploadActionBar";
import { PROFILE_COPY } from "./upload/uploadSettingsModel";
import { useUploadDraft } from "./upload/useUploadDraft";

export default function UploadSettings({
    profile = "editor",
}: {
    profile?: UploadProfileId;
}) {
    const copy = PROFILE_COPY[profile];
    const { toast } = useToast();
    const { data, isLoading, isError } = useUploadConfig(profile);
    const updateMutation = useUpdateUploadConfig(profile);
    const resetMutation = useResetUploadConfig(profile);
    const [confirmResetAll, setConfirmResetAll] = useState(false);
    const form = useUploadDraft(data);

    if (isError) {
        return (
            <p className="text-sm text-destructive">
                Failed to load upload configuration. Reload the page to retry.
            </p>
        );
    }

    if (isLoading || !form.draft || !data) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-28 w-full" />
                <Skeleton className="h-28 w-full" />
            </div>
        );
    }

    const controls = {
        draft: form.draft,
        defaults: data.defaults,
        errors: form.errors,
        setField: form.setField,
        resetField: form.resetField,
        canResetField: form.canResetField,
        copy,
        maxBytesLimit: data.limits.maxBytes,
    };
    const isDirty = Object.keys(form.payload).length > 0;
    const hasErrors = Object.keys(form.errors).length > 0;
    const isSaving = updateMutation.isPending || resetMutation.isPending;

    const handleSave = () => {
        updateMutation.mutate(form.payload, {
            onSuccess: (result) => {
                form.adopt(result.config);
                toast({ title: "Upload settings saved" });
            },
            onError: (error) =>
                toast({
                    title: "Failed to save upload settings",
                    description: error.message,
                    variant: "destructive",
                }),
        });
    };

    const handleResetAll = () => {
        resetMutation.mutate(undefined, {
            onSuccess: () => {
                setConfirmResetAll(false);
                toast({
                    title: "Upload settings reset",
                    description: "Defaults apply to every field again.",
                });
            },
            onError: (error) =>
                toast({
                    title: "Failed to reset upload settings",
                    description: error.message,
                    variant: "destructive",
                }),
        });
    };

    return (
        <div className="space-y-8">
            <UploadActionBar
                isDirty={isDirty}
                canSave={!hasErrors}
                isSaving={isSaving}
                onDiscard={form.discard}
                onSave={handleSave}
            />

            {/* Keyed so a discard also clears half-typed tag / MIME inputs. */}
            <div key={form.revision} className="space-y-8">
                <StatusSection controls={controls} />
                <Separator />
                <DestinationSection
                    controls={controls}
                    uploadBasePath={data.uploadBasePath}
                />
                <Separator />
                <AcceptedFilesSection controls={controls} />
                <Separator />
                <ProcessingSection controls={controls} />
            </div>

            <Separator />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                    Fields without an override use the deployment defaults
                    (overridable through <code>{copy.envVar}</code>).
                </p>
                <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setConfirmResetAll(true)}
                    disabled={isSaving}
                >
                    Reset all to defaults
                </Button>
            </div>

            <ResetAllDialog
                open={confirmResetAll}
                onOpenChange={setConfirmResetAll}
                onConfirm={handleResetAll}
            />
        </div>
    );
}
