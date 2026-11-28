"use client";

import { useState } from "react";
import {
    ArrowDown,
    ArrowUp,
    Bookmark,
    ChevronDown,
    ChevronUp,
    FileOutput,
    Image as ImageIcon,
    Minimize2,
    Plus,
    Save,
    Star,
    Trash2,
} from "lucide-react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/utils";
import type {
    PostProcessingOperation,
    PostProcessingPreset,
    PostProcessingType,
    ResizeFit,
} from "@/types/media";

interface PostProcessingBuilderProps {
    operations: PostProcessingOperation[];
    onChange: (operations: PostProcessingOperation[]) => void;
    disabled?: boolean;
    /** Hide the duplicated title when the builder is already inside a titled section. */
    compact?: boolean;
    presetsAvailable?: boolean;
    presetsLoading?: boolean;
    presetNames?: string[];
    defaultPresetName?: string | null;
    onGetPreset?: (name: string) => PostProcessingPreset | null;
    onSavePreset?: (
        name: string,
        operations: PostProcessingOperation[],
        description?: string,
    ) => Promise<boolean>;
    onDeletePreset?: (name: string) => Promise<boolean>;
    onSetDefaultPreset?: (name: string | null) => Promise<boolean>;
}

const OPERATION_LABELS: Record<PostProcessingType, string> = {
    resize: "Resize",
    compress: "Compress",
    convertFormat: "Convert format",
};

const FIT_LABELS: Record<ResizeFit, string> = {
    cover: "Cover (crop to fill)",
    contain: "Contain (fit within)",
    fill: "Fill (stretch)",
    inside: "Inside (fit, no upscale)",
    outside: "Outside (cover, no downscale)",
};

function createDefaultOperation(
    type: PostProcessingType,
): PostProcessingOperation {
    switch (type) {
        case "resize":
            return { type: "resize", config: { fit: "inside" } };
        case "compress":
            return { type: "compress", config: { quality: 85 } };
        case "convertFormat":
            return {
                type: "convertFormat",
                config: { format: "webp", quality: 85 },
            };
    }
}

function OperationIcon({ type }: { type: PostProcessingType }) {
    switch (type) {
        case "resize":
            return <ImageIcon className="h-4 w-4" />;
        case "compress":
            return <Minimize2 className="h-4 w-4" />;
        default:
            return <FileOutput className="h-4 w-4" />;
    }
}

interface OperationCardProps {
    operation: PostProcessingOperation;
    index: number;
    total: number;
    disabled: boolean;
    onUpdate: (index: number, operation: PostProcessingOperation) => void;
    onRemove: (index: number) => void;
    onMove: (index: number, direction: -1 | 1) => void;
}

function OperationCard({
    operation,
    index,
    total,
    disabled,
    onUpdate,
    onRemove,
    onMove,
}: OperationCardProps) {
    const [expanded, setExpanded] = useState(true);

    const setConfig = (patch: Record<string, unknown>) => {
        onUpdate(index, {
            ...operation,
            config: { ...operation.config, ...patch },
        } as PostProcessingOperation);
    };

    return (
        <div className={cn("rounded-md border", disabled && "opacity-60")}>
            <div className="flex items-center gap-2 p-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                    <OperationIcon type={operation.type} />
                    <Badge variant="outline">
                        {OPERATION_LABELS[operation.type]}
                    </Badge>
                </div>
                <div className="ml-auto flex items-center">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label="Move operation up"
                        onClick={() => onMove(index, -1)}
                        disabled={disabled || index === 0}
                    >
                        <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label="Move operation down"
                        onClick={() => onMove(index, 1)}
                        disabled={disabled || index === total - 1}
                    >
                        <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label="Remove operation"
                        onClick={() => onRemove(index)}
                        disabled={disabled}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label={
                            expanded ? "Collapse operation" : "Expand operation"
                        }
                        onClick={() => setExpanded((current) => !current)}
                    >
                        {expanded ? (
                            <ChevronUp className="h-4 w-4" />
                        ) : (
                            <ChevronDown className="h-4 w-4" />
                        )}
                    </Button>
                </div>
            </div>

            {expanded && (
                <div className="space-y-3 border-t p-3">
                    {operation.type === "resize" && (
                        <>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label>Width (px)</Label>
                                    <Input
                                        type="number"
                                        min={1}
                                        value={operation.config.width ?? ""}
                                        disabled={disabled}
                                        onChange={(event) =>
                                            setConfig({
                                                width: event.target.value
                                                    ? Number(event.target.value)
                                                    : undefined,
                                            })
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Height (px)</Label>
                                    <Input
                                        type="number"
                                        min={1}
                                        value={operation.config.height ?? ""}
                                        disabled={disabled}
                                        onChange={(event) =>
                                            setConfig({
                                                height: event.target.value
                                                    ? Number(event.target.value)
                                                    : undefined,
                                            })
                                        }
                                    />
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <Label>Fit</Label>
                                <Select
                                    value={operation.config.fit ?? "inside"}
                                    disabled={disabled}
                                    onValueChange={(value) =>
                                        setConfig({ fit: value })
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {(
                                            Object.keys(
                                                FIT_LABELS,
                                            ) as ResizeFit[]
                                        ).map((fit) => (
                                            <SelectItem key={fit} value={fit}>
                                                {FIT_LABELS[fit]}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </>
                    )}

                    {operation.type === "compress" && (
                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                                <Label>Quality</Label>
                                <span className="tabular-nums text-muted-foreground">
                                    {operation.config.quality ?? 85}%
                                </span>
                            </div>
                            <Slider
                                value={[operation.config.quality ?? 85]}
                                min={1}
                                max={100}
                                step={1}
                                disabled={disabled}
                                onValueChange={(value) =>
                                    setConfig({ quality: value[0] })
                                }
                            />
                        </div>
                    )}

                    {operation.type === "convertFormat" && (
                        <>
                            <div className="space-y-1.5">
                                <Label>Format</Label>
                                <Select
                                    value={operation.config.format}
                                    disabled={disabled}
                                    onValueChange={(value) =>
                                        setConfig({ format: value })
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="jpeg">
                                            JPEG
                                        </SelectItem>
                                        <SelectItem value="png">PNG</SelectItem>
                                        <SelectItem value="webp">
                                            WebP
                                        </SelectItem>
                                        <SelectItem value="avif">
                                            AVIF
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-sm">
                                    <Label>Quality</Label>
                                    <span className="tabular-nums text-muted-foreground">
                                        {operation.config.quality ?? 85}%
                                    </span>
                                </div>
                                <Slider
                                    value={[operation.config.quality ?? 85]}
                                    min={1}
                                    max={100}
                                    step={1}
                                    disabled={disabled}
                                    onValueChange={(value) =>
                                        setConfig({ quality: value[0] })
                                    }
                                />
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

export function PostProcessingBuilder({
    operations,
    onChange,
    disabled = false,
    compact = false,
    presetsAvailable = false,
    presetsLoading = false,
    presetNames = [],
    defaultPresetName = null,
    onGetPreset,
    onSavePreset,
    onDeletePreset,
    onSetDefaultPreset,
}: PostProcessingBuilderProps) {
    const [presetToLoad, setPresetToLoad] = useState("");
    const [saveOpen, setSaveOpen] = useState(false);
    const [manageOpen, setManageOpen] = useState(false);
    const [presetName, setPresetName] = useState("");
    const [presetDescription, setPresetDescription] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

    const addOperation = (type: PostProcessingType) => {
        onChange([...operations, createDefaultOperation(type)]);
    };

    const updateOperation = (
        index: number,
        operation: PostProcessingOperation,
    ) => {
        const next = [...operations];
        next[index] = operation;
        onChange(next);
    };

    const removeOperation = (index: number) => {
        onChange(operations.filter((_, current) => current !== index));
    };

    const moveOperation = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= operations.length) return;
        const next = [...operations];
        [next[index], next[target]] = [next[target], next[index]];
        onChange(next);
    };

    const loadPreset = (name: string) => {
        const preset = onGetPreset?.(name);
        if (preset) onChange([...preset.operations]);
        setPresetToLoad("");
    };

    const savePreset = async () => {
        if (!onSavePreset) return;
        const name = presetName.trim();
        if (!name) return;
        setIsSaving(true);
        const saved = await onSavePreset(
            name,
            operations,
            presetDescription.trim() || undefined,
        );
        setIsSaving(false);
        if (saved) {
            setSaveOpen(false);
            setPresetName("");
            setPresetDescription("");
        }
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                {!compact && (
                    <div className="flex items-center gap-2 text-sm font-medium">
                        Post-upload processing
                        {operations.length > 0 && (
                            <Badge variant="secondary">
                                {operations.length} step
                                {operations.length === 1 ? "" : "s"}
                            </Badge>
                        )}
                    </div>
                )}
                {presetsAvailable && (
                    <div className="flex items-center gap-1.5">
                        <Select
                            value={presetToLoad}
                            onValueChange={loadPreset}
                            disabled={disabled || presetsLoading}
                        >
                            <SelectTrigger
                                className="h-8 w-[150px]"
                                aria-label="Load processing preset"
                            >
                                <SelectValue placeholder="Load preset" />
                            </SelectTrigger>
                            <SelectContent>
                                {presetNames.length === 0 && (
                                    <SelectItem value="__none" disabled>
                                        No presets
                                    </SelectItem>
                                )}
                                {presetNames.map((name) => (
                                    <SelectItem key={name} value={name}>
                                        {name}
                                        {defaultPresetName === name
                                            ? " (default)"
                                            : ""}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSaveOpen(true)}
                            disabled={
                                disabled || operations.length === 0 || isSaving
                            }
                        >
                            <Save />
                            Save
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setManageOpen(true)}
                            disabled={disabled || presetsLoading}
                        >
                            <Bookmark />
                            Manage
                        </Button>
                    </div>
                )}
            </div>

            <p className="text-xs text-muted-foreground">
                Processing steps run in order after the upload completes.
            </p>

            {operations.length > 0 && (
                <div className="space-y-2">
                    {operations.map((operation, index) => (
                        <OperationCard
                            key={`${operation.type}-${index}`}
                            operation={operation}
                            index={index}
                            total={operations.length}
                            disabled={disabled}
                            onUpdate={updateOperation}
                            onRemove={removeOperation}
                            onMove={moveOperation}
                        />
                    ))}
                </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addOperation("resize")}
                    disabled={disabled}
                >
                    <Plus />
                    Resize
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addOperation("compress")}
                    disabled={disabled}
                >
                    <Plus />
                    Compress
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addOperation("convertFormat")}
                    disabled={disabled}
                >
                    <Plus />
                    Convert
                </Button>
                {operations.length > 0 && (
                    <>
                        <Separator
                            orientation="vertical"
                            className="mx-1 h-6"
                        />
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => onChange([])}
                            disabled={disabled}
                        >
                            <Trash2 />
                            Clear all
                        </Button>
                    </>
                )}
            </div>

            {presetsAvailable && onSavePreset && (
                <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
                    <DialogContent className="sm:max-w-sm">
                        <DialogHeader>
                            <DialogTitle>Save as preset</DialogTitle>
                            <DialogDescription>
                                Reuse this processing chain for future uploads.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="media-preset-name">Name</Label>
                                <Input
                                    id="media-preset-name"
                                    value={presetName}
                                    onChange={(event) =>
                                        setPresetName(event.target.value)
                                    }
                                    placeholder="e.g. blog-hero"
                                />
                                {presetNames.includes(presetName.trim()) && (
                                    <p className="text-xs text-amber-600">
                                        A preset with this name will be
                                        overwritten.
                                    </p>
                                )}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="media-preset-description">
                                    Description
                                </Label>
                                <Input
                                    id="media-preset-description"
                                    value={presetDescription}
                                    onChange={(event) =>
                                        setPresetDescription(event.target.value)
                                    }
                                    placeholder="Optional"
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button
                                variant="outline"
                                onClick={() => setSaveOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={() => void savePreset()}
                                disabled={
                                    isSaving ||
                                    presetName.trim().length === 0 ||
                                    operations.length === 0
                                }
                            >
                                {isSaving ? "Saving…" : "Save preset"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}

            {presetsAvailable &&
                onGetPreset &&
                onDeletePreset &&
                onSetDefaultPreset && (
                    <Dialog open={manageOpen} onOpenChange={setManageOpen}>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle>Manage presets</DialogTitle>
                                <DialogDescription>
                                    Load, set a default, or delete saved
                                    processing chains.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="max-h-72 space-y-2 overflow-y-auto">
                                {presetNames.length === 0 && (
                                    <p className="py-4 text-center text-sm text-muted-foreground">
                                        No presets saved yet.
                                    </p>
                                )}
                                {presetNames.map((name) => {
                                    const preset = onGetPreset(name);
                                    const isDefault =
                                        defaultPresetName === name;
                                    return (
                                        <div
                                            key={name}
                                            className="flex items-center justify-between gap-2 rounded-md border p-2"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <p className="truncate text-sm font-medium">
                                                        {name}
                                                    </p>
                                                    {isDefault && (
                                                        <Badge variant="secondary">
                                                            Default
                                                        </Badge>
                                                    )}
                                                </div>
                                                {preset?.description && (
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        {preset.description}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex shrink-0">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-7 w-7"
                                                    aria-label={`Load preset ${name}`}
                                                    onClick={() =>
                                                        loadPreset(name)
                                                    }
                                                >
                                                    <Bookmark className="h-3.5 w-3.5" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-7 w-7"
                                                    aria-label={
                                                        isDefault
                                                            ? `Clear default preset ${name}`
                                                            : `Set ${name} as default preset`
                                                    }
                                                    onClick={() =>
                                                        void onSetDefaultPreset(
                                                            isDefault
                                                                ? null
                                                                : name,
                                                        )
                                                    }
                                                >
                                                    <Star
                                                        className={`h-3.5 w-3.5 ${isDefault ? "fill-current text-amber-500" : ""}`}
                                                    />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-7 w-7 text-destructive hover:text-destructive"
                                                    aria-label={`Delete preset ${name}`}
                                                    onClick={() =>
                                                        setDeleteTarget(name)
                                                    }
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </DialogContent>
                    </Dialog>
                )}

            <AlertDialog
                open={deleteTarget !== null}
                onOpenChange={(open) => {
                    if (!open) setDeleteTarget(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete preset “{deleteTarget}”?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            The processing chain will be removed. This cannot be
                            undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => {
                                if (deleteTarget && onDeletePreset) {
                                    void onDeletePreset(deleteTarget);
                                }
                                setDeleteTarget(null);
                            }}
                        >
                            Delete preset
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
