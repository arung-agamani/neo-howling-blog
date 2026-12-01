"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { slugFromTitle } from "@/utils/slug";

interface EditorSlugFieldProps {
    /** An existing post has an editable slug; a new one gets it on first save. */
    hasPost: boolean;
    title: string;
    slug: string;
    /** The slug the server currently has. */
    savedSlug: string;
    isPublished: boolean;
    onChange: (value: string) => void;
}

export function EditorSlugField({
    hasPost,
    title,
    slug,
    savedSlug,
    isPublished,
    onChange,
}: EditorSlugFieldProps) {
    const normalized = slugFromTitle(slug);

    return (
        <div className="space-y-2">
            <Label htmlFor="settings-slug">URL slug</Label>
            {hasPost ? (
                <>
                    <div className="flex items-center rounded-md border border-input focus-within:ring-1 focus-within:ring-ring">
                        <span className="select-none border-r px-3 py-2 font-mono text-xs text-muted-foreground">
                            /post/
                        </span>
                        <Input
                            id="settings-slug"
                            value={slug}
                            onChange={(event) => onChange(event.target.value)}
                            className="rounded-none border-0 font-mono text-xs shadow-none focus-visible:ring-0"
                        />
                    </div>
                    {normalized !== slug && slug.trim() ? (
                        <p className="text-xs text-muted-foreground">
                            Saved as{" "}
                            <code className="font-mono">/post/{normalized}</code>
                        </p>
                    ) : isPublished && normalized !== savedSlug ? (
                        <p className="text-xs text-amber-600">
                            Changing the URL of a published post breaks
                            existing links.
                        </p>
                    ) : (
                        <p className="text-xs text-muted-foreground">
                            Changing this changes the public URL.
                        </p>
                    )}
                </>
            ) : (
                <>
                    <p className="rounded-md bg-muted px-3 py-2 font-mono text-xs text-muted-foreground">
                        /post/{slugFromTitle(title) || "…"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        Assigned when you save; editable afterwards.
                    </p>
                </>
            )}
        </div>
    );
}

export default EditorSlugField;
