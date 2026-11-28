"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
    ChevronDown,
    ChevronUp,
    File as FileIcon,
    Film,
    Music,
    Plus,
    Trash2,
    Upload,
    X,
} from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import TagInput from "@/components/editor/TagInput";
import { useMediaPresets } from "@/hooks/media/useMediaPresets";
import { getAcceptedFileTypes } from "@/lib/media/validation";
import { formatFileSize } from "@/lib/media/format";
import type {
    FileWithOptions,
    PostProcessingOperation,
    UploadOptions,
} from "@/types/media";
import { PostProcessingBuilder } from "./PostProcessingBuilder";

interface MediaUploadDialogProps {
    open: boolean;
    files: File[];
    onConfirm: (filesWithOptions: FileWithOptions[]) => void | Promise<void>;
    onCancel: () => void;
}

interface UploadItem {
    id: string;
    file: File;
    preview: string | null;
    options: UploadOptions;
}

function kindOf(file: File) {
    if (file.type.startsWith("image/")) return "image";
    if (file.type.startsWith("video/")) return "video";
    if (file.type.startsWith("audio/")) return "audio";
    return "file";
}

function FileKindIcon({ file }: { file: File }) {
    const kind = kindOf(file);
    if (kind === "video") return <Film className="h-4 w-4" />;
    if (kind === "audio") return <Music className="h-4 w-4" />;
    return <FileIcon className="h-4 w-4" />;
}

let itemCounter = 0;

export function MediaUploadDialog({
    open,
    files,
    onConfirm,
    onCancel,
}: MediaUploadDialogProps) {
    const {
        isAvailable: presetsAvailable,
        isLoading: presetsLoading,
        presetNames,
        defaultPresetName,
        getPreset,
        getDefaultPresetOperations,
        savePreset,
        deletePreset,
        setDefaultPreset,
    } = useMediaPresets();

    const [items, setItems] = useState<UploadItem[]>([]);
    const [activeIndex, setActiveIndex] = useState(0);
    const [processingOpen, setProcessingOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const previewsRef = useRef<Set<string>>(new Set());
    const defaultsAppliedRef = useRef(false);
    const defaultOperationsRef = useRef(getDefaultPresetOperations);
    defaultOperationsRef.current = getDefaultPresetOperations;

    useEffect(() => {
        if (!open) return;
        const defaults = defaultOperationsRef.current();
        const next = files.map((file) => ({
            id: `upload-${itemCounter++}`,
            file,
            preview: createPreview(file),
            options: {
                generateThumbnail: false,
                postProcessings: file.type.startsWith("image/")
                    ? [...defaults]
                    : [],
            },
        }));
        setItems(next);
        setActiveIndex(0);
        setProcessingOpen(false);
        defaultsAppliedRef.current = defaults.length > 0;

        return () => {
            for (const item of next) revokePreview(item.preview);
        };
    }, [open, files]);

    // Presets load asynchronously; apply the default chain to untouched image
    // items if it arrives after the dialog was populated.
    useEffect(() => {
        if (!open || presetsLoading || defaultsAppliedRef.current) return;
        const defaults = defaultOperationsRef.current();
        if (defaults.length === 0) return;
        defaultsAppliedRef.current = true;
        setItems((current) =>
            current.map((item) =>
                item.file.type.startsWith("image/") &&
                (item.options.postProcessings?.length ?? 0) === 0
                    ? {
                          ...item,
                          options: {
                              ...item.options,
                              postProcessings: [...defaults],
                          },
                      }
                    : item,
            ),
        );
    }, [open, presetsLoading]);

    useEffect(() => {
        if (open) return;
        setItems((current) => {
            for (const item of current) revokePreview(item.preview);
            return [];
        });
    }, [open]);

    const activeItem = items[activeIndex] ?? null;
    const activeKind = activeItem ? kindOf(activeItem.file) : "file";

    const createPreview = (file: File) => {
        const url = URL.createObjectURL(file);
        previewsRef.current.add(url);
        return url;
    };

    const revokePreview = (url: string | null) => {
        if (!url) return;
        URL.revokeObjectURL(url);
        previewsRef.current.delete(url);
    };

    useEffect(() => {
        const previews = previewsRef.current;
        return () => {
            for (const url of previews) URL.revokeObjectURL(url);
            previews.clear();
        };
    }, []);

    const updateOptions = (patch: Partial<UploadOptions>) => {
        setItems((current) =>
            current.map((item, index) =>
                index === activeIndex
                    ? { ...item, options: { ...item.options, ...patch } }
                    : item,
            ),
        );
    };

    const addFiles = (fileList: FileList | null) => {
        if (!fileList?.length) return;
        const defaults = defaultOperationsRef.current();
        const appended = Array.from(fileList).map((file) => ({
            id: `upload-${itemCounter++}`,
            file,
            preview: createPreview(file),
            options: {
                generateThumbnail: false,
                postProcessings: file.type.startsWith("image/")
                    ? [...defaults]
                    : [],
            },
        }));
        setItems((current) => [...current, ...appended]);
    };

    const removeFile = (index: number) => {
        setItems((current) => {
            const target = current[index];
            revokePreview(target?.preview ?? null);
            return current.filter((_, currentIndex) => currentIndex !== index);
        });
        setActiveIndex((current) =>
            Math.max(0, Math.min(current, items.length - 2)),
        );
    };

    const canSubmit = items.length > 0;

    const submit = async () => {
        if (!canSubmit) return;
        const payload: FileWithOptions[] = items.map((item) => ({
            file: item.file,
            options: {
                ...item.options,
                title: item.options.title?.trim() || undefined,
                caption: item.options.caption?.trim() || undefined,
                description: item.options.description?.trim() || undefined,
                folder: item.options.folder?.trim() || undefined,
            },
        }));
        await onConfirm(payload);
    };

    const totalSize = useMemo(
        () => items.reduce((total, item) => total + item.file.size, 0),
        [items],
    );

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen) onCancel();
            }}
        >
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Upload media</DialogTitle>
                    <DialogDescription>
                        {items.length} file{items.length === 1 ? "" : "s"} ·{" "}
                        {formatFileSize(totalSize)}. Configure metadata for each
                        file before uploading.
                    </DialogDescription>
                </DialogHeader>

                {items.length === 0 ? (
                    <div className="space-y-3 py-6 text-center">
                        <p className="text-sm text-muted-foreground">
                            No files selected.
                        </p>
                        <Button
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <Plus />
                            Add files
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <Tabs
                            value={String(activeIndex)}
                            onValueChange={(value) => {
                                setActiveIndex(Number(value));
                                setProcessingOpen(false);
                            }}
                        >
                            <TabsList className="w-full justify-start overflow-x-auto">
                                {items.map((item, index) => (
                                    <TabsTrigger
                                        key={item.id}
                                        value={String(index)}
                                        className="max-w-[180px] gap-1.5"
                                    >
                                        <FileKindIcon file={item.file} />
                                        <span className="truncate">
                                            {item.file.name}
                                        </span>
                                        <span
                                            role="button"
                                            tabIndex={0}
                                            aria-label={`Remove ${item.file.name}`}
                                            className="ml-1 rounded p-0.5 hover:bg-muted"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                removeFile(index);
                                            }}
                                            onKeyDown={(event) => {
                                                if (event.key === "Enter") {
                                                    event.stopPropagation();
                                                    removeFile(index);
                                                }
                                            }}
                                        >
                                            <X className="h-3 w-3" />
                                        </span>
                                    </TabsTrigger>
                                ))}
                            </TabsList>

                            {items.map((item, index) => (
                                <TabsContent
                                    key={item.id}
                                    value={String(index)}
                                    className="space-y-4 pt-3"
                                >
                                    <div className="rounded-md border bg-muted/30 p-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p
                                                    className="truncate text-sm font-medium"
                                                    title={item.file.name}
                                                >
                                                    {item.file.name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {formatFileSize(
                                                        item.file.size,
                                                    )}{" "}
                                                    · {item.file.type || "unknown"}
                                                </p>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7 text-destructive hover:text-destructive"
                                                aria-label={`Remove ${item.file.name}`}
                                                onClick={() => removeFile(index)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>

                                        {item.preview && kindOf(item.file) === "image" && (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                                src={item.preview}
                                                alt={item.file.name}
                                                className="mx-auto mt-2 max-h-56 object-contain"
                                            />
                                        )}
                                        {item.preview && kindOf(item.file) === "video" && (
                                            <video
                                                src={item.preview}
                                                controls
                                                className="mx-auto mt-2 max-h-56"
                                            />
                                        )}
                                    </div>

                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <Label>Title</Label>
                                            <Input
                                                value={
                                                    item.options.title ?? ""
                                                }
                                                onChange={(event) =>
                                                    updateOptions({
                                                        title: event.target
                                                            .value,
                                                    })
                                                }
                                                placeholder="Display name"
                                            />
                                        </div>
                                        {activeKind === "image" && (
                                            <div className="space-y-1.5">
                                                <Label>Alt text</Label>
                                                <Input
                                                    value={
                                                        item.options.altText ??
                                                        ""
                                                    }
                                                    onChange={(event) =>
                                                        updateOptions({
                                                            altText:
                                                                event.target
                                                                    .value,
                                                        })
                                                    }
                                                    placeholder="Describe the image"
                                                />
                                            </div>
                                        )}
                                        <div className="space-y-1.5">
                                            <Label>Folder</Label>
                                            <Input
                                                value={
                                                    item.options.folder ?? ""
                                                }
                                                onChange={(event) =>
                                                    updateOptions({
                                                        folder: event.target
                                                            .value,
                                                    })
                                                }
                                                placeholder="e.g. blog/2026"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label>Tags</Label>
                                            <TagInput
                                                value={
                                                    item.options.tags ?? []
                                                }
                                                onChange={(tags) =>
                                                    updateOptions({ tags })
                                                }
                                                placeholder="Add tags…"
                                                showHint={false}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label>Caption</Label>
                                        <Textarea
                                            rows={2}
                                            value={item.options.caption ?? ""}
                                            onChange={(event) =>
                                                updateOptions({
                                                    caption: event.target.value,
                                                })
                                            }
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Description</Label>
                                        <Textarea
                                            rows={2}
                                            value={
                                                item.options.description ?? ""
                                            }
                                            onChange={(event) =>
                                                updateOptions({
                                                    description:
                                                        event.target.value,
                                                })
                                            }
                                        />
                                    </div>

                                    {activeKind === "image" && (
                                        <>
                                            <div className="flex items-center justify-between rounded-md border p-3">
                                                <div>
                                                    <p className="text-sm font-medium">
                                                        Generate thumbnail
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        Create a thumbnail
                                                        variant for this image.
                                                    </p>
                                                </div>
                                                <Switch
                                                    checked={
                                                        item.options
                                                            .generateThumbnail ??
                                                        false
                                                    }
                                                    onCheckedChange={(
                                                        checked,
                                                    ) =>
                                                        updateOptions({
                                                            generateThumbnail:
                                                                checked,
                                                        })
                                                    }
                                                    aria-label="Generate thumbnail"
                                                />
                                            </div>

                                            <div className="rounded-md border">
                                                <button
                                                    type="button"
                                                    className="flex w-full items-center justify-between p-3 text-left text-sm font-medium"
                                                    onClick={() =>
                                                        setProcessingOpen(
                                                            (current) =>
                                                                !current,
                                                        )
                                                    }
                                                    aria-expanded={
                                                        processingOpen
                                                    }
                                                >
                                                    <span className="flex items-center gap-2">
                                                        Post-upload processing
                                                        {(item.options
                                                            .postProcessings
                                                            ?.length ?? 0) >
                                                            0 && (
                                                            <Badge variant="secondary">
                                                                {
                                                                    item.options
                                                                        .postProcessings
                                                                        ?.length
                                                                }{" "}
                                                                step
                                                                {(item.options
                                                                    .postProcessings
                                                                    ?.length ??
                                                                    0) > 1
                                                                    ? "s"
                                                                    : ""}
                                                            </Badge>
                                                        )}
                                                    </span>
                                                    {processingOpen ? (
                                                        <ChevronUp className="h-4 w-4" />
                                                    ) : (
                                                        <ChevronDown className="h-4 w-4" />
                                                    )}
                                                </button>
                                                {processingOpen && (
                                                    <div className="border-t p-3">
                                                        <PostProcessingBuilder
                                                            compact
                                                            operations={
                                                                item.options
                                                                    .postProcessings ??
                                                                []
                                                            }
                                                            onChange={(
                                                                operations: PostProcessingOperation[],
                                                            ) =>
                                                                updateOptions({
                                                                    postProcessings:
                                                                        operations,
                                                                })
                                                            }
                                                            presetsAvailable={
                                                                presetsAvailable
                                                            }
                                                            presetsLoading={
                                                                presetsLoading
                                                            }
                                                            presetNames={
                                                                presetNames
                                                            }
                                                            defaultPresetName={
                                                                defaultPresetName
                                                            }
                                                            onGetPreset={
                                                                getPreset
                                                            }
                                                            onSavePreset={
                                                                savePreset
                                                            }
                                                            onDeletePreset={
                                                                deletePreset
                                                            }
                                                            onSetDefaultPreset={
                                                                setDefaultPreset
                                                            }
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </>
                                    )}
                                </TabsContent>
                            ))}
                        </Tabs>

                        <div className="flex items-center justify-between gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <Plus />
                                Add files
                            </Button>
                            {items.length > 1 && (
                                <p className="text-xs text-muted-foreground">
                                    Configuring file {activeIndex + 1} of{" "}
                                    {items.length}
                                </p>
                            )}
                        </div>
                    </div>
                )}

                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={getAcceptedFileTypes()}
                    className="hidden"
                    onChange={(event) => {
                        addFiles(event.target.files);
                        event.target.value = "";
                    }}
                />

                <DialogFooter>
                    <Button variant="outline" onClick={onCancel}>
                        Cancel
                    </Button>
                    <Button
                        onClick={() => void submit()}
                        disabled={!canSubmit}
                    >
                        <Upload />
                        Upload all files
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
