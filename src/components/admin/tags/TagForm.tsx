"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/utils/index";
import type { Tag } from "@/types";
import { TAG_COLOR_OPTIONS } from "./types";

const tagSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Tag name is required")
        .max(50, "Tag name must be 50 characters or less"),
    description: z
        .string()
        .max(500, "Description must be 500 characters or less"),
    color: z.union([
        z.literal(""),
        z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid color"),
    ]),
});

type TagFormFields = z.infer<typeof tagSchema>;

export interface TagFormValues {
    name: string;
    description: string;
    color: string;
    aliases: string[];
}

interface TagFormProps {
    tag?: Tag;
    submitLabel: string;
    onSubmit: (values: TagFormValues) => Promise<void>;
    onCancel: () => void;
    /** Rendered at the left of the footer, e.g. a delete button. */
    footerStart?: React.ReactNode;
}

export default function TagForm({
    tag,
    submitLabel,
    onSubmit,
    onCancel,
    footerStart,
}: TagFormProps) {
    const {
        register,
        handleSubmit,
        watch,
        setValue,
        formState: { errors, isSubmitting },
    } = useForm<TagFormFields>({
        resolver: zodResolver(tagSchema),
        defaultValues: {
            name: tag?.name ?? "",
            description: tag?.description ?? "",
            color: tag?.color ?? "",
        },
    });
    const [aliases, setAliases] = useState<string[]>(tag?.aliases ?? []);
    const [aliasInput, setAliasInput] = useState("");
    const [submitError, setSubmitError] = useState<string | null>(null);

    const color = watch("color");
    const name = watch("name");

    const addAlias = () => {
        const alias = aliasInput.trim().toLowerCase();
        if (alias && alias !== name.trim().toLowerCase()) {
            setAliases((current) =>
                current.includes(alias) ? current : [...current, alias],
            );
        }
        setAliasInput("");
    };

    const submit = handleSubmit(async (values) => {
        setSubmitError(null);
        try {
            // A half-typed alias would otherwise be lost on submit.
            const pending = aliasInput.trim().toLowerCase();
            const finalAliases =
                pending && !aliases.includes(pending)
                    ? [...aliases, pending]
                    : aliases;
            await onSubmit({
                name: values.name.trim().toLowerCase(),
                description: values.description.trim(),
                color: values.color,
                aliases: finalAliases,
            });
        } catch (error) {
            setSubmitError(
                error instanceof Error ? error.message : "Something went wrong",
            );
        }
    });

    return (
        <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="tag-name">Name</Label>
                <Input
                    id="tag-name"
                    autoFocus
                    placeholder="e.g. javascript"
                    {...register("name")}
                />
                {errors.name && (
                    <p className="text-xs text-destructive">
                        {errors.name.message}
                    </p>
                )}
                {tag && name.trim().toLowerCase() !== tag.name && (
                    <p className="text-xs text-amber-600">
                        Renaming updates every post that uses this tag.
                    </p>
                )}
            </div>

            <div className="space-y-2">
                <Label htmlFor="tag-description">Description</Label>
                <Textarea
                    id="tag-description"
                    rows={3}
                    placeholder="Optional"
                    {...register("description")}
                />
                {errors.description && (
                    <p className="text-xs text-destructive">
                        {errors.description.message}
                    </p>
                )}
            </div>

            <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex flex-wrap items-center gap-2">
                    {TAG_COLOR_OPTIONS.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            title={option.name}
                            aria-label={option.name}
                            aria-pressed={color === option.value}
                            onClick={() => setValue("color", option.value)}
                            className={cn(
                                "flex h-7 w-7 items-center justify-center rounded-full border-2 border-transparent text-white",
                                color === option.value &&
                                    "border-foreground ring-2 ring-offset-2",
                            )}
                            style={{ backgroundColor: option.value }}
                        >
                            {color === option.value && (
                                <Check className="h-4 w-4" />
                            )}
                        </button>
                    ))}
                    {color && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setValue("color", "")}
                        >
                            Clear
                        </Button>
                    )}
                </div>
            </div>

            <div className="space-y-2">
                <Label htmlFor="tag-alias">Aliases</Label>
                <div className="flex gap-2">
                    <Input
                        id="tag-alias"
                        value={aliasInput}
                        placeholder="Add an alias and press Enter"
                        onChange={(e) => setAliasInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                addAlias();
                            }
                        }}
                    />
                    <Button type="button" variant="outline" onClick={addAlias}>
                        Add
                    </Button>
                </div>
                {aliases.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                        {aliases.map((alias) => (
                            <Badge
                                key={alias}
                                variant="secondary"
                                className="gap-1"
                            >
                                {alias}
                                <button
                                    type="button"
                                    aria-label={`Remove alias ${alias}`}
                                    onClick={() =>
                                        setAliases((current) =>
                                            current.filter((a) => a !== alias),
                                        )
                                    }
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </Badge>
                        ))}
                    </div>
                )}
            </div>

            {submitError && (
                <p role="alert" className="text-sm text-destructive">
                    {submitError}
                </p>
            )}

            <div className="flex items-center justify-between gap-2 pt-2">
                <div>{footerStart}</div>
                <div className="flex gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onCancel}
                        disabled={isSubmitting}
                    >
                        Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        {submitLabel}
                    </Button>
                </div>
            </div>
        </form>
    );
}
