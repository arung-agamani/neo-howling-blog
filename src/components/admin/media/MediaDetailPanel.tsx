"use client";

import { useEffect, useState } from "react";
import {
    Check,
    ChevronDown,
    ChevronUp,
    Copy,
    Crop,
    Download,
    ExternalLink,
    Image as ImageIcon,
    Loader2,
    Maximize2,
    SlidersHorizontal,
    Trash2,
    X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import TagInput from "@/components/editor/TagInput";
import {
    copyToClipboard,
    downloadFile,
    formatDate,
    formatDimensions,
    formatDuration,
    formatFileSize,
    getPreviewUrl,
    getVariantsInfo,
    isImage,
    supportsImageProcessing,
    supportsVariants,
} from "@/lib/media/format";
import type { MediaDetailPanelProps, MediaItem } from "@/types/media";
import { getMediaIcon } from "./mediaIcons";
import {
    ConvertMediaDialog,
    GenerateVariantsDialog,
    OptimizeMediaDialog,
    ResizeMediaDialog,
} from "./MediaProcessingDialogs";

interface MediaDetailPanelPropsWithClass extends MediaDetailPanelProps {
    className?: string;
}

function InfoRow({
    label,
    value,
}: {
    label: string;
    value: React.ReactNode;
}) {
    return (
        <div className="flex items-start justify-between gap-3 text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className="max-w-[65%] break-words text-right">{value}</span>
        </div>
    );
}

export function MediaDetailPanel({
    item,
    onClose,
    onUpdate,
    onDelete,
    onDownload,
    onGenerateVariants,
    onDeleteVariant,
    onCustomCrop,
    onResize,
    onOptimize,
    onConvert,
    isProcessing = false,
    onConfirmSelection,
    confirmLabel = "Use selected",
    confirmDisabledReason,
    className,
}: MediaDetailPanelPropsWithClass) {
    const [title, setTitle] = useState("");
    const [altText, setAltText] = useState("");
    const [caption, setCaption] = useState("");
    const [description, setDescription] = useState("");
    const [tags, setTags] = useState<string[]>([]);
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [copied, setCopied] = useState(false);
    const [variantsExpanded, setVariantsExpanded] = useState(true);
    const [processingExpanded, setProcessingExpanded] = useState(false);
    const [resizeOpen, setResizeOpen] = useState(false);
    const [optimizeOpen, setOptimizeOpen] = useState(false);
    const [convertOpen, setConvertOpen] = useState(false);
    const [variantsOpen, setVariantsOpen] = useState(false);

    useEffect(() => {
        if (!item) return;
        setTitle(item.title || "");
        setAltText(item.altText || "");
        setCaption(item.caption || "");
        setDescription(item.description || "");
        setTags(item.tags || []);
        setIsEditing(false);
        setCopied(false);
    }, [item]);

    const handleSave = async () => {
        if (!item) return;
        setIsSaving(true);
        try {
            await onUpdate(item.id, {
                title: title || undefined,
                altText: altText || undefined,
                caption: caption || undefined,
                description: description || undefined,
                tags,
            });
            setIsEditing(false);
        } catch {
            // The shared hook surfaces the error through its snackbar state.
        } finally {
            setIsSaving(false);
        }
    };

    const handleCopyUrl = async (url: string) => {
        if (await copyToClipboard(url)) {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        }
    };

    if (!item) {
        return (
            <div
                className={`flex h-full items-center justify-center p-6 text-center text-sm text-muted-foreground ${className ?? ""}`}
            >
                Select a media item to view details
            </div>
        );
    }

    const Icon = getMediaIcon(item.type);
    const variants = getVariantsInfo(item);

    return (
        <div
            className={`flex h-full min-h-0 flex-col bg-background ${className ?? ""}`}
        >
            <div className="flex items-center justify-between border-b px-4 py-3">
                <h2 className="font-semibold">Media details</h2>
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Close details"
                    onClick={onClose}
                >
                    <X />
                </Button>
            </div>

            {isProcessing && (
                <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing…
                </div>
            )}

            <div className="flex-1 space-y-5 overflow-y-auto p-4">
                <div className="flex h-48 items-center justify-center overflow-hidden rounded-md border bg-muted">
                    {isImage(item) && item.url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={getPreviewUrl(item)}
                            alt={item.altText || item.title || item.filename}
                            className="h-full w-full object-contain"
                            loading="lazy"
                            decoding="async"
                        />
                    ) : (
                        <Icon className="h-20 w-20 text-muted-foreground/50" />
                    )}
                </div>

                <div className="flex items-center gap-1 rounded-md bg-muted/50 px-2 py-1.5">
                    <span
                        className="min-w-0 flex-1 truncate text-xs text-muted-foreground"
                        title={item.url}
                    >
                        {item.url}
                    </span>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                aria-label="Open media in a new tab"
                                onClick={() =>
                                    window.open(item.url, "_blank", "noopener")
                                }
                            >
                                <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>Open</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                aria-label="Copy media URL"
                                onClick={() => void handleCopyUrl(item.url)}
                            >
                                {copied ? (
                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                )}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            {copied ? "Copied" : "Copy URL"}
                        </TooltipContent>
                    </Tooltip>
                </div>

                <div className="space-y-3">
                    <div className="space-y-1.5">
                        <Label htmlFor="media-detail-title">Title</Label>
                        <Input
                            id="media-detail-title"
                            value={title}
                            onChange={(event) => {
                                setTitle(event.target.value);
                                setIsEditing(true);
                            }}
                        />
                    </div>
                    {isImage(item) && (
                        <div className="space-y-1.5">
                            <Label htmlFor="media-detail-alt">Alt text</Label>
                            <Input
                                id="media-detail-alt"
                                value={altText}
                                onChange={(event) => {
                                    setAltText(event.target.value);
                                    setIsEditing(true);
                                }}
                            />
                            <p className="text-xs text-muted-foreground">
                                Describe the image for accessibility.
                            </p>
                        </div>
                    )}
                    <div className="space-y-1.5">
                        <Label htmlFor="media-detail-caption">Caption</Label>
                        <Textarea
                            id="media-detail-caption"
                            rows={2}
                            value={caption}
                            onChange={(event) => {
                                setCaption(event.target.value);
                                setIsEditing(true);
                            }}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="media-detail-description">
                            Description
                        </Label>
                        <Textarea
                            id="media-detail-description"
                            rows={3}
                            value={description}
                            onChange={(event) => {
                                setDescription(event.target.value);
                                setIsEditing(true);
                            }}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>Tags</Label>
                        <TagInput
                            id="media-detail-tags"
                            value={tags}
                            onChange={(nextTags) => {
                                setTags(nextTags);
                                setIsEditing(true);
                            }}
                            placeholder="Add tags…"
                            showHint={false}
                        />
                    </div>

                    {isEditing && (
                        <Button
                            className="w-full"
                            onClick={() => void handleSave()}
                            disabled={isSaving}
                        >
                            {isSaving ? "Saving…" : "Save changes"}
                        </Button>
                    )}
                </div>

                {supportsVariants(item) && (
                    <>
                        <Separator />
                        <div>
                            <button
                                type="button"
                                className="flex w-full items-center justify-between text-sm font-semibold"
                                onClick={() =>
                                    setVariantsExpanded((current) => !current)
                                }
                                aria-expanded={variantsExpanded}
                            >
                                <span>
                                    Image variants ({item.variants.length})
                                </span>
                                {variantsExpanded ? (
                                    <ChevronUp className="h-4 w-4" />
                                ) : (
                                    <ChevronDown className="h-4 w-4" />
                                )}
                            </button>

                            {variantsExpanded && (
                                <div className="mt-3 space-y-2">
                                    {variants.length === 0 && (
                                        <p className="text-xs text-muted-foreground">
                                            No variants generated yet.
                                        </p>
                                    )}
                                    {variants.map((variant) => (
                                        <div
                                            key={variant.name}
                                            className="flex items-start justify-between gap-2 rounded-md border p-2"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium">
                                                    {variant.label}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {variant.dimensions} ·{" "}
                                                    {variant.size}
                                                </p>
                                            </div>
                                            <div className="flex shrink-0">
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-7 w-7"
                                                            aria-label={`Open ${variant.label}`}
                                                            onClick={() =>
                                                                window.open(
                                                                    variant.url,
                                                                    "_blank",
                                                                    "noopener",
                                                                )
                                                            }
                                                        >
                                                            <ExternalLink className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        Open
                                                    </TooltipContent>
                                                </Tooltip>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-7 w-7"
                                                            aria-label={`Copy ${variant.label} URL`}
                                                            onClick={() =>
                                                                void handleCopyUrl(
                                                                    variant.url,
                                                                )
                                                            }
                                                        >
                                                            <Copy className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        Copy URL
                                                    </TooltipContent>
                                                </Tooltip>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-7 w-7"
                                                            aria-label={`Download ${variant.label}`}
                                                            onClick={() =>
                                                                downloadFile(
                                                                    variant.url,
                                                                    `${item.filename}-${variant.name}`,
                                                                )
                                                            }
                                                        >
                                                            <Download className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        Download
                                                    </TooltipContent>
                                                </Tooltip>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-7 w-7 text-destructive hover:text-destructive"
                                                            aria-label={`Delete ${variant.label}`}
                                                            disabled={
                                                                isProcessing
                                                            }
                                                            onClick={() =>
                                                                void onDeleteVariant(
                                                                    variant.name,
                                                                )
                                                            }
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        Delete variant
                                                    </TooltipContent>
                                                </Tooltip>
                                            </div>
                                        </div>
                                    ))}
                                    <div className="grid gap-1.5 pt-1">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                setVariantsOpen(true)
                                            }
                                            disabled={isProcessing}
                                        >
                                            <ImageIcon />
                                            Generate variants
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => onCustomCrop(item)}
                                            disabled={isProcessing}
                                        >
                                            <Crop />
                                            Custom crop variant
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {supportsImageProcessing(item) && (
                    <>
                        <Separator />
                        <div>
                            <button
                                type="button"
                                className="flex w-full items-center justify-between text-sm font-semibold"
                                onClick={() =>
                                    setProcessingExpanded((current) => !current)
                                }
                                aria-expanded={processingExpanded}
                            >
                                <span>Image processing</span>
                                {processingExpanded ? (
                                    <ChevronUp className="h-4 w-4" />
                                ) : (
                                    <ChevronDown className="h-4 w-4" />
                                )}
                            </button>
                            {processingExpanded && (
                                <div className="mt-3 grid gap-1.5">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setResizeOpen(true)}
                                        disabled={isProcessing}
                                    >
                                        <Maximize2 />
                                        Resize image
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setOptimizeOpen(true)}
                                        disabled={isProcessing}
                                    >
                                        <SlidersHorizontal />
                                        Optimize / compress
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setConvertOpen(true)}
                                        disabled={isProcessing}
                                    >
                                        <SlidersHorizontal />
                                        Convert format
                                    </Button>
                                </div>
                            )}
                        </div>
                    </>
                )}

                <Separator />

                <div className="space-y-2">
                    <h3 className="text-sm font-semibold">File information</h3>
                    <div className="space-y-1.5">
                        <InfoRow label="Filename" value={item.filename} />
                        <InfoRow label="File type" value={item.mimeType} />
                        <InfoRow
                            label="File size"
                            value={formatFileSize(item.fileSize)}
                        />
                        {item.width && item.height && (
                            <InfoRow
                                label="Dimensions"
                                value={formatDimensions(item)}
                            />
                        )}
                        {item.duration ? (
                            <InfoRow
                                label="Duration"
                                value={formatDuration(item.duration)}
                            />
                        ) : null}
                        <InfoRow
                            label="Uploaded"
                            value={formatDate(item.uploadedAt)}
                        />
                        <InfoRow
                            label="Uploaded by"
                            value={item.uploader?.name || "Unknown"}
                        />
                        {item.usageCount > 0 && (
                            <InfoRow
                                label="Usage count"
                                value={String(item.usageCount)}
                            />
                        )}
                    </div>
                </div>

                <Separator />

                <div className="space-y-1.5">
                    <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => onDownload(item)}
                    >
                        <Download />
                        Download original
                    </Button>
                    <Button
                        variant="outline"
                        className="w-full text-amber-700 hover:text-amber-800 dark:text-amber-300"
                        onClick={() => onDelete(false)}
                    >
                        <Trash2 />
                        Move to trash
                    </Button>
                    <Button
                        variant="outline"
                        className="w-full text-destructive hover:text-destructive"
                        onClick={() => onDelete(true)}
                    >
                        <Trash2 />
                        Delete permanently
                    </Button>
                </div>
            </div>

            {onConfirmSelection && (
                <div className="border-t p-3">
                    <Button
                        className="w-full"
                        size="lg"
                        onClick={onConfirmSelection}
                        disabled={Boolean(confirmDisabledReason)}
                    >
                        {confirmLabel}
                    </Button>
                    {confirmDisabledReason && (
                        <p className="mt-2 text-center text-xs text-muted-foreground">
                            {confirmDisabledReason}
                        </p>
                    )}
                </div>
            )}

            <ResizeMediaDialog
                open={resizeOpen}
                item={item}
                onOpenChange={setResizeOpen}
                onResize={onResize}
                disabled={isProcessing}
            />
            <OptimizeMediaDialog
                open={optimizeOpen}
                item={item}
                onOpenChange={setOptimizeOpen}
                onOptimize={onOptimize}
                disabled={isProcessing}
            />
            <ConvertMediaDialog
                open={convertOpen}
                item={item}
                onOpenChange={setConvertOpen}
                onConvert={onConvert}
                disabled={isProcessing}
            />
            <GenerateVariantsDialog
                open={variantsOpen}
                item={item}
                onOpenChange={setVariantsOpen}
                onGenerate={onGenerateVariants}
                disabled={isProcessing}
            />
        </div>
    );
}
