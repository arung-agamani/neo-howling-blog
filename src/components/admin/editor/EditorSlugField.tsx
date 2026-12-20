"use client";

import type { ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isDiaryEntry } from "@/lib/diary";
import { slugFromTitle } from "@/utils/slug";

interface EditorSlugFieldProps {
    /** Id of the post being edited; empty before the first save. */
    postId: string;
    title: string;
    slug: string;
    /** The slug the server currently has. */
    savedSlug: string;
    /** Current tags; diary entries live under /diary. */
    tags: string[];
    /** Tags the server currently has, to spot a move between sections. */
    savedTags: string[];
    /** The post has been public at some point, so its URL may be shared. */
    everPublished: boolean;
    onChange: (value: string) => void;
}

export function EditorSlugField({
    postId,
    title,
    slug,
    savedSlug,
    tags,
    savedTags,
    everPublished,
    onChange,
}: EditorSlugFieldProps) {
    const prefix = isDiaryEntry(tags) ? "/diary/" : "/post/";
    const titleSlug = slugFromTitle(title);

    if (!postId) {
        return (
            <div className="space-y-2">
                <Label htmlFor="settings-slug">URL slug</Label>
                <p className="rounded-md bg-muted px-3 py-2 font-mono text-xs text-muted-foreground">
                    {prefix}
                    {titleSlug || "…"}
                </p>
                <p className="text-xs text-muted-foreground">
                    Assigned from the title when you save; editable afterwards.
                </p>
            </div>
        );
    }

    const normalized = slugFromTitle(slug);
    // Autosave-created drafts use their id until a save or publish names them.
    const provisional = savedSlug === postId && normalized === postId;
    const savedPrefix = isDiaryEntry(savedTags) ? "/diary/" : "/post/";
    const movesSection = everPublished && savedPrefix !== prefix;

    let hint: { text: ReactNode; warn?: boolean };
    if (slug.trim() && !normalized) {
        hint = { text: "Enter letters or numbers.", warn: true };
    } else if (provisional) {
        hint = {
            text: "Temporary. Saving or publishing sets it from the title.",
        };
    } else if (normalized !== slug && slug.trim()) {
        hint = {
            text: (
                <>
                    Saved as{" "}
                    <code className="font-mono">
                        {prefix}
                        {normalized}
                    </code>
                </>
            ),
        };
    } else if (everPublished && normalized !== savedSlug) {
        hint = {
            text: (
                <>
                    <code className="font-mono">
                        {savedPrefix}
                        {savedSlug}
                    </code>{" "}
                    will redirect to the new URL.
                </>
            ),
            warn: true,
        };
    } else if (everPublished) {
        hint = { text: "Changing this changes the public URL." };
    } else {
        hint = { text: "Not public yet, so changing it breaks nothing." };
    }

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <Label htmlFor="settings-slug">URL slug</Label>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 px-2 text-xs"
                    disabled={!titleSlug || titleSlug === normalized}
                    onClick={() => onChange(titleSlug)}
                >
                    <RefreshCw className="h-3 w-3" />
                    Regenerate from title
                </Button>
            </div>
            <div className="flex items-center rounded-md border border-input focus-within:ring-1 focus-within:ring-ring">
                <span className="select-none border-r px-3 py-2 font-mono text-xs text-muted-foreground">
                    {prefix}
                </span>
                <Input
                    id="settings-slug"
                    value={slug}
                    onChange={(event) => onChange(event.target.value)}
                    className="rounded-none border-0 font-mono text-xs shadow-none focus-visible:ring-0"
                />
            </div>
            <p
                className={`text-xs ${
                    hint.warn ? "text-amber-600" : "text-muted-foreground"
                }`}
            >
                {hint.text}
            </p>
            {movesSection && (
                <p className="text-xs text-amber-600">
                    These tags move the post from {savedPrefix} to {prefix};
                    links to{" "}
                    <code className="font-mono">
                        {savedPrefix}
                        {savedSlug}
                    </code>{" "}
                    will stop working.
                </p>
            )}
        </div>
    );
}

export default EditorSlugField;
