"use client";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

interface EditorVisibilitySectionProps {
    isPublishing: boolean;
    onUnpublish: () => void;
}

/** Only rendered for published posts. */
export function EditorVisibilitySection({
    isPublishing,
    onUnpublish,
}: EditorVisibilitySectionProps) {
    return (
        <div className="space-y-2 border-t pt-4">
            <Label>Visibility</Label>
            <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                    This post is publicly visible.
                </p>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={onUnpublish}
                    disabled={isPublishing}
                >
                    Unpublish
                </Button>
            </div>
        </div>
    );
}

export default EditorVisibilitySection;
