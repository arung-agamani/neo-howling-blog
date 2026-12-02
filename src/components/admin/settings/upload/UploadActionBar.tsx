import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function UploadActionBar({
    isDirty,
    canSave,
    isSaving,
    onDiscard,
    onSave,
}: {
    isDirty: boolean;
    canSave: boolean;
    isSaving: boolean;
    onDiscard: () => void;
    onSave: () => void;
}) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
                {isDirty ? (
                    <>
                        <span className="h-2 w-2 rounded-full bg-amber-500" />
                        Unsaved changes
                    </>
                ) : (
                    <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        All changes saved
                    </>
                )}
            </p>
            <div className="flex items-center gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onDiscard}
                    disabled={!isDirty || isSaving}
                >
                    Discard
                </Button>
                <Button
                    size="sm"
                    onClick={onSave}
                    disabled={!isDirty || !canSave || isSaving}
                >
                    Save changes
                </Button>
            </div>
        </div>
    );
}
