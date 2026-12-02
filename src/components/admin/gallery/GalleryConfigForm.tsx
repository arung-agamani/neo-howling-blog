"use client";

import React, { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, ImageIcon, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import EditorMediaSheet from "@/components/admin/editor/EditorMediaSheet";
import { useSaveGalleryConfig } from "@/hooks/api/useGalleryConfig";
import { useToast } from "@/hooks/use-toast";
import {
    GALLERY_FORM_DEFAULTS,
    configToForm,
    formToConfig,
    galleryFormSchema,
    type GalleryFormValues,
} from "@/lib/galleryConfigForm";
import type { GalleryConfig } from "@/types/GalleryConfig";
import GalleryConfigPreview from "./GalleryConfigPreview";

const SIZES = ["cover", "contain", "auto"];
const POSITIONS = [
    "center",
    "top",
    "bottom",
    "left",
    "right",
    "top left",
    "top right",
    "bottom left",
    "bottom right",
];
const REPEATS = ["no-repeat", "repeat", "repeat-x", "repeat-y"];
const ATTACHMENTS = ["scroll", "fixed", "local"];

function OptionSelect({
    label,
    value,
    options,
    onChange,
}: {
    label: string;
    value: string;
    options: string[];
    onChange: (value: string) => void;
}) {
    return (
        <div className="space-y-2">
            <Label>{label}</Label>
            <Select value={value} onValueChange={onChange}>
                <SelectTrigger aria-label={label}>
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option} value={option}>
                            {option}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}

export default function GalleryConfigForm({ config }: { config: GalleryConfig }) {
    const { toast } = useToast();
    const save = useSaveGalleryConfig();
    const [mediaOpen, setMediaOpen] = useState(false);

    const {
        register,
        control,
        handleSubmit,
        reset,
        setValue,
        formState: { errors, isDirty },
    } = useForm<GalleryFormValues>({
        resolver: zodResolver(galleryFormSchema),
        defaultValues: configToForm(config),
    });

    // Pick up the saved config again after a save or refetch.
    useEffect(() => {
        reset(configToForm(config));
    }, [config, reset]);

    const values = useWatch({ control });
    const parsed = galleryFormSchema.safeParse({
        ...GALLERY_FORM_DEFAULTS,
        ...values,
    });
    // Preview the in-progress edit; while the form is invalid show the last valid state.
    const previewBackground = parsed.success
        ? formToConfig(parsed.data).background
        : config.background;

    const onSubmit = async (form: GalleryFormValues) => {
        try {
            await save.mutateAsync(formToConfig(form));
            toast({ title: "Gallery configuration saved" });
        } catch (error) {
            toast({
                title: "Failed to save gallery configuration",
                description: error instanceof Error ? error.message : undefined,
                variant: "destructive",
            });
        }
    };

    const isImage = values.backgroundType === "image";

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Action bar */}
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
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={!isDirty || save.isPending}
                        onClick={() => reset(configToForm(config))}
                    >
                        Discard
                    </Button>
                    <Button
                        type="submit"
                        size="sm"
                        disabled={save.isPending || !isDirty}
                    >
                        {save.isPending ? (
                            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                        ) : (
                            <Save className="mr-1 h-4 w-4" />
                        )}
                        Save changes
                    </Button>
                </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
                <div className="space-y-6">
                    <Controller
                        control={control}
                        name="backgroundType"
                        render={({ field }) => (
                            <div className="space-y-2">
                                <Label>Type</Label>
                                <Select
                                    value={field.value}
                                    onValueChange={field.onChange}
                                >
                                    <SelectTrigger
                                        className="w-48"
                                        aria-label="Background type"
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="color">
                                            Solid color
                                        </SelectItem>
                                        <SelectItem value="image">Image</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    />

                    {!isImage && (
                        <div className="space-y-2">
                            <Label htmlFor="gallery-color">Background color</Label>
                            <div className="flex items-center gap-3">
                                <Input
                                    id="gallery-color"
                                    placeholder="#09090f"
                                    {...register("color")}
                                />
                                <div
                                    className="h-10 w-10 shrink-0 rounded-md border"
                                    style={{
                                        backgroundColor: values.color || undefined,
                                    }}
                                    aria-hidden
                                />
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {errors.color?.message ??
                                    "Any valid CSS color (hex, rgb, hsl…)"}
                            </p>
                        </div>
                    )}

                    {isImage && (
                        <div className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="gallery-image">Image URL</Label>
                                <div className="flex gap-2">
                                    <Input
                                        id="gallery-image"
                                        placeholder="https://example.com/background.jpg"
                                        {...register("imageUrl")}
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setMediaOpen(true)}
                                    >
                                        <ImageIcon className="mr-2 h-4 w-4" />
                                        Media library
                                    </Button>
                                </div>
                                {errors.imageUrl && (
                                    <p className="text-sm text-destructive">
                                        {errors.imageUrl.message}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Controller
                                    control={control}
                                    name="size"
                                    render={({ field }) => (
                                        <OptionSelect
                                            label="Size"
                                            value={field.value}
                                            options={SIZES}
                                            onChange={field.onChange}
                                        />
                                    )}
                                />
                                <Controller
                                    control={control}
                                    name="position"
                                    render={({ field }) => (
                                        <OptionSelect
                                            label="Position"
                                            value={field.value}
                                            options={POSITIONS}
                                            onChange={field.onChange}
                                        />
                                    )}
                                />
                                <Controller
                                    control={control}
                                    name="repeat"
                                    render={({ field }) => (
                                        <OptionSelect
                                            label="Repeat"
                                            value={field.value}
                                            options={REPEATS}
                                            onChange={field.onChange}
                                        />
                                    )}
                                />
                                <Controller
                                    control={control}
                                    name="attachment"
                                    render={({ field }) => (
                                        <OptionSelect
                                            label="Attachment"
                                            value={field.value}
                                            options={ATTACHMENTS}
                                            onChange={field.onChange}
                                        />
                                    )}
                                />
                            </div>

                            <div className="space-y-3 rounded-md border p-4">
                                <Controller
                                    control={control}
                                    name="overlayEnabled"
                                    render={({ field }) => (
                                        <div className="flex items-center gap-3">
                                            <Switch
                                                id="gallery-overlay"
                                                checked={field.value}
                                                onCheckedChange={field.onChange}
                                            />
                                            <Label htmlFor="gallery-overlay">
                                                Overlay on image
                                            </Label>
                                        </div>
                                    )}
                                />
                                {values.overlayEnabled && (
                                    <div className="space-y-2">
                                        <Label htmlFor="gallery-overlay-color">
                                            Overlay color
                                        </Label>
                                        <div className="flex items-center gap-3">
                                            <Input
                                                id="gallery-overlay-color"
                                                placeholder="rgba(0,0,0,0.6)"
                                                {...register("overlayColor")}
                                            />
                                            <div
                                                className="h-10 w-10 shrink-0 rounded-md border"
                                                style={{
                                                    backgroundColor:
                                                        values.overlayColor ||
                                                        undefined,
                                                }}
                                                aria-hidden
                                            />
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            {errors.overlayColor?.message ??
                                                "CSS color with alpha, e.g. rgba(0,0,0,0.6)"}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className="space-y-2 lg:sticky lg:top-6 lg:self-start">
                    <Label>Preview</Label>
                    <GalleryConfigPreview background={previewBackground} />
                </div>
            </div>

            <EditorMediaSheet
                open={mediaOpen}
                onOpenChange={setMediaOpen}
                selectLabel="Use as background"
                selectableTypes={["Image"]}
                onPick={(item) =>
                    setValue("imageUrl", item.url, {
                        shouldValidate: true,
                        shouldDirty: true,
                    })
                }
            />
        </form>
    );
}
