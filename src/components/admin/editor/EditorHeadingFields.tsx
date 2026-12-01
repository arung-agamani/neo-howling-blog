"use client";

import type { RefObject } from "react";
import TagInput from "@/components/editor/TagInput";
import { Label } from "@/components/ui/label";

interface EditorHeadingFieldsProps {
    title: string;
    excerpt: string;
    tags: string[];
    titleInputRef: RefObject<HTMLInputElement | null>;
    onTitleChange: (value: string) => void;
    onExcerptChange: (value: string) => void;
    onTagsChange: (value: string[]) => void;
}

/** Title, short description, and tags above the post body. */
export function EditorHeadingFields({
    title,
    excerpt,
    tags,
    titleInputRef,
    onTitleChange,
    onExcerptChange,
    onTagsChange,
}: EditorHeadingFieldsProps) {
    return (
        <>
            <input
                ref={titleInputRef}
                value={title}
                onChange={(event) => onTitleChange(event.target.value)}
                placeholder="Post title"
                aria-label="Post title"
                className="w-full border-0 bg-transparent p-0 text-4xl font-bold tracking-tight outline-none placeholder:text-muted-foreground/40"
            />
            <input
                value={excerpt}
                onChange={(event) => onExcerptChange(event.target.value)}
                placeholder="Add a short description (optional)"
                aria-label="Post description"
                className="mt-3 w-full border-0 bg-transparent p-0 text-lg text-muted-foreground outline-none placeholder:text-muted-foreground/40"
            />

            <div className="mt-6">
                <Label
                    htmlFor="post-tags"
                    className="text-xs uppercase tracking-wider text-muted-foreground"
                >
                    Tags
                </Label>
                <div className="mt-2">
                    <TagInput
                        id="post-tags"
                        value={tags}
                        onChange={onTagsChange}
                        placeholder="react, nextjs, tutorial"
                    />
                </div>
            </div>
        </>
    );
}

export default EditorHeadingFields;
