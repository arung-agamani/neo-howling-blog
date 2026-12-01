"use client";

import Link from "next/link";
import { ArrowLeft, Image as ImageIcon, Settings2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EditorAutosaveIndicator } from "./EditorAutosaveIndicator";
import type { EditorAutosaveIndicatorProps } from "./EditorAutosaveIndicator";
import { POSTS_LIST_PATH } from "./constants";

interface EditorTopBarProps {
    isPublished: boolean;
    isSaving: boolean;
    isPublishing: boolean;
    autosaveStatus: EditorAutosaveIndicatorProps;
    onOpenSettings: () => void;
    onOpenMedia: () => void;
    onSave: () => void;
    onPublish: () => void;
}

/** Navigation, save state, and the two actions that matter. */
export function EditorTopBar({
    isPublished,
    isSaving,
    isPublishing,
    autosaveStatus,
    onOpenSettings,
    onOpenMedia,
    onSave,
    onPublish,
}: EditorTopBarProps) {
    return (
        <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur">
            <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-2">
                <Button variant="ghost" size="sm" asChild>
                    <Link href={POSTS_LIST_PATH}>
                        <ArrowLeft className="mr-1 h-4 w-4" />
                        Posts
                    </Link>
                </Button>

                <Badge
                    variant={isPublished ? "default" : "secondary"}
                    className="ml-1"
                >
                    {isPublished ? "Published" : "Draft"}
                </Badge>

                <span className="ml-auto hidden text-xs text-muted-foreground sm:flex">
                    <EditorAutosaveIndicator {...autosaveStatus} />
                </span>

                <Button variant="ghost" size="sm" onClick={onOpenMedia}>
                    <ImageIcon className="mr-1 h-4 w-4" />
                    Media
                </Button>

                <Button variant="ghost" size="sm" onClick={onOpenSettings}>
                    <Settings2 className="mr-1 h-4 w-4" />
                    Settings
                </Button>

                {isPublished ? (
                    <Button size="sm" onClick={onSave} disabled={isSaving}>
                        {isSaving ? "Saving…" : "Save changes"}
                    </Button>
                ) : (
                    <>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onSave}
                            disabled={isSaving || isPublishing}
                        >
                            Save
                        </Button>
                        <Button
                            size="sm"
                            onClick={onPublish}
                            disabled={isSaving || isPublishing}
                        >
                            {isPublishing ? "Publishing…" : "Publish"}
                        </Button>
                    </>
                )}
            </div>
        </header>
    );
}

export default EditorTopBar;
