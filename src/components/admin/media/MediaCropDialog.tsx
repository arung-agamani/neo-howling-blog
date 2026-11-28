"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
    Cropper,
    CropperPreview,
    type CropperPreviewRef,
    type CropperRef,
} from "react-advanced-cropper";
import "react-advanced-cropper/dist/style.css";
import {
    FlipHorizontal,
    FlipVertical,
    Loader2,
    RotateCcw,
    RotateCw,
    ZoomIn,
    ZoomOut,
} from "lucide-react";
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
import { Slider } from "@/components/ui/slider";
import type {
    CropCoordinates,
    ImageTransforms,
    MediaItem,
} from "@/types/media";

const ASPECT_PRESETS = [
    { key: "free", label: "Free", value: undefined },
    { key: "1:1", label: "1:1 (square)", value: 1 },
    { key: "4:3", label: "4:3", value: 4 / 3 },
    { key: "3:4", label: "3:4", value: 3 / 4 },
    { key: "16:9", label: "16:9", value: 16 / 9 },
    { key: "9:16", label: "9:16", value: 9 / 16 },
    { key: "3:2", label: "3:2", value: 3 / 2 },
    { key: "2:3", label: "2:3", value: 2 / 3 },
] as const;

interface MediaCropDialogProps {
    open: boolean;
    item: MediaItem | null;
    onOpenChange: (open: boolean) => void;
    onConfirm: (
        variantName: string,
        coordinates: CropCoordinates,
        transforms: ImageTransforms,
    ) => void;
    isProcessing?: boolean;
}

export default function MediaCropDialog({
    open,
    item,
    onOpenChange,
    onConfirm,
    isProcessing = false,
}: MediaCropDialogProps) {
    const cropperRef = useRef<CropperRef>(null);
    const previewRef = useRef<CropperPreviewRef>(null);
    const [variantName, setVariantName] = useState("");
    const [aspectKey, setAspectKey] = useState<string>("free");
    const [zoom, setZoom] = useState(1);
    const [rotation, setRotation] = useState(0);
    const [flipHorizontal, setFlipHorizontal] = useState(false);
    const [flipVertical, setFlipVertical] = useState(false);
    const [cropDimensions, setCropDimensions] = useState<{
        width: number;
        height: number;
    } | null>(null);
    const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
    const [isLoadingImage, setIsLoadingImage] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);

    useEffect(() => {
        if (!open || !item) return;
        setVariantName("");
        setAspectKey("free");
        setZoom(1);
        setRotation(0);
        setFlipHorizontal(false);
        setFlipVertical(false);
        setCropDimensions(null);
        setImageDataUrl(null);
        setLoadError(null);
        setIsLoadingImage(true);

        let cancelled = false;
        const load = async () => {
            try {
                const response = await fetch(
                    `/api/v1/media/${item.id}/proxy`,
                    { credentials: "include" },
                );
                if (!response.ok) {
                    throw new Error(`Failed to load image (${response.status})`);
                }
                const blob = await response.blob();
                if (cancelled) return;
                const reader = new FileReader();
                reader.onloadend = () => {
                    if (cancelled) return;
                    setImageDataUrl(reader.result as string);
                    setIsLoadingImage(false);
                };
                reader.onerror = () => {
                    if (cancelled) return;
                    setLoadError("Failed to read image data");
                    setIsLoadingImage(false);
                };
                reader.readAsDataURL(blob);
            } catch (error) {
                if (cancelled) return;
                setLoadError(
                    error instanceof Error
                        ? error.message
                        : "Failed to load image",
                );
                setIsLoadingImage(false);
            }
        };

        void load();
        return () => {
            cancelled = true;
        };
    }, [open, item]);

    const existingNames = item?.variants.map((variant) => variant.name) ?? [];
    const normalizedName = variantName.trim();
    const duplicate = existingNames.includes(normalizedName.toLowerCase());
    const nameError = !normalizedName
        ? "Variant name is required"
        : !/^[a-zA-Z0-9_-]+$/.test(normalizedName)
          ? "Use letters, numbers, dashes, and underscores only"
          : normalizedName.length > 100
            ? "Maximum length is 100 characters"
            : duplicate
              ? "A variant with this name already exists (will be replaced)"
              : null;
    const isValidName = nameError === null || duplicate;

    const handleChange = useCallback(() => {
        const cropper = cropperRef.current;
        if (!cropper) return;
        const coordinates = cropper.getCoordinates();
        if (coordinates) {
            setCropDimensions({
                width: Math.round(coordinates.width),
                height: Math.round(coordinates.height),
            });
        }
        previewRef.current?.refresh();
    }, []);

    const handleConfirm = () => {
        const cropper = cropperRef.current;
        if (!cropper || !isValidName) return;
        const coordinates = cropper.getCoordinates();
        if (!coordinates) return;

        onConfirm(
            normalizedName,
            {
                left: Math.round(coordinates.left),
                top: Math.round(coordinates.top),
                width: Math.round(coordinates.width),
                height: Math.round(coordinates.height),
            },
            { rotate: rotation, flipHorizontal, flipVertical },
        );
    };

    const aspectRatio = ASPECT_PRESETS.find(
        (preset) => preset.key === aspectKey,
    )?.value;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="grid h-[92dvh] max-h-[92dvh] w-[calc(100vw-2rem)] max-w-5xl grid-rows-[auto_minmax(0,1fr)_auto] gap-4 overflow-hidden">
                <DialogHeader>
                    <DialogTitle>Create custom crop variant</DialogTitle>
                    <DialogDescription>
                        {item
                            ? `Crop ${item.filename} and save it as a named variant.`
                            : "Crop and save a named variant."}
                    </DialogDescription>
                </DialogHeader>

                {isLoadingImage && (
                    <div className="flex h-full min-h-0 items-center justify-center">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                )}

                {loadError && (
                    <div className="min-h-0 overflow-y-auto rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                        {loadError}
                    </div>
                )}

                {!isLoadingImage && !loadError && imageDataUrl && (
                    <div className="flex min-h-0 min-w-0 flex-col gap-4 lg:flex-row">
                        <div className="h-[38dvh] min-h-[220px] w-full shrink-0 overflow-hidden rounded-md bg-slate-950 lg:h-auto lg:min-h-0 lg:w-auto lg:flex-1">
                            <Cropper
                                ref={cropperRef}
                                src={imageDataUrl}
                                onChange={handleChange}
                                stencilProps={{
                                    aspectRatio,
                                    grid: true,
                                }}
                                style={{ height: "100%", width: "100%" }}
                            />
                        </div>

                        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto pr-1 lg:w-72 lg:flex-none lg:pr-0">
                            <div className="space-y-1.5">
                                <Label htmlFor="media-crop-name">
                                    Variant name
                                </Label>
                                <Input
                                    id="media-crop-name"
                                    value={variantName}
                                    onChange={(event) =>
                                        setVariantName(event.target.value)
                                    }
                                    placeholder="e.g. hero-banner"
                                    disabled={isProcessing}
                                />
                                <p
                                    className={`text-xs ${nameError && !duplicate ? "text-destructive" : "text-muted-foreground"}`}
                                >
                                    {nameError ??
                                        "Letters, numbers, dashes, and underscores."}
                                </p>
                            </div>

                            <div className="space-y-1.5">
                                <Label>Aspect ratio</Label>
                                <Select
                                    value={aspectKey}
                                    onValueChange={setAspectKey}
                                    disabled={isProcessing}
                                >
                                    <SelectTrigger aria-label="Crop aspect ratio">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {ASPECT_PRESETS.map((preset) => (
                                            <SelectItem
                                                key={preset.key}
                                                value={preset.key}
                                            >
                                                {preset.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-sm">
                                    <Label>Zoom</Label>
                                    <span className="tabular-nums text-muted-foreground">
                                        {Math.round(zoom * 100)}%
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Zoom out"
                                        disabled={isProcessing}
                                        onClick={() => {
                                            cropperRef.current?.zoomImage(0.8);
                                            setZoom((current) =>
                                                Math.max(current * 0.8, 0.1),
                                            );
                                        }}
                                    >
                                        <ZoomOut />
                                    </Button>
                                    <Slider
                                        value={[zoom]}
                                        min={0.1}
                                        max={5}
                                        step={0.1}
                                        disabled={isProcessing}
                                        aria-label="Zoom"
                                        onValueChange={(value) => {
                                            const next = value[0];
                                            if (next === zoom) return;
                                            cropperRef.current?.zoomImage(
                                                next / zoom,
                                            );
                                            setZoom(next);
                                        }}
                                    />
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Zoom in"
                                        disabled={isProcessing}
                                        onClick={() => {
                                            cropperRef.current?.zoomImage(1.25);
                                            setZoom((current) =>
                                                Math.min(current * 1.25, 5),
                                            );
                                        }}
                                    >
                                        <ZoomIn />
                                    </Button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>Transform</Label>
                                <div className="flex flex-wrap gap-1">
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        aria-label="Rotate left"
                                        disabled={isProcessing}
                                        onClick={() => {
                                            cropperRef.current?.rotateImage(-90);
                                            setRotation(
                                                (current) =>
                                                    (current - 90 + 360) % 360,
                                            );
                                        }}
                                    >
                                        <RotateCcw />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        aria-label="Rotate right"
                                        disabled={isProcessing}
                                        onClick={() => {
                                            cropperRef.current?.rotateImage(90);
                                            setRotation(
                                                (current) => (current + 90) % 360,
                                            );
                                        }}
                                    >
                                        <RotateCw />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        aria-label="Flip horizontally"
                                        disabled={isProcessing}
                                        onClick={() => {
                                            cropperRef.current?.flipImage(
                                                true,
                                                false,
                                            );
                                            setFlipHorizontal(
                                                (current) => !current,
                                            );
                                        }}
                                    >
                                        <FlipHorizontal />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        aria-label="Flip vertically"
                                        disabled={isProcessing}
                                        onClick={() => {
                                            cropperRef.current?.flipImage(
                                                false,
                                                true,
                                            );
                                            setFlipVertical(
                                                (current) => !current,
                                            );
                                        }}
                                    >
                                        <FlipVertical />
                                    </Button>
                                </div>
                            </div>

                            <div className="space-y-2 rounded-md border p-2">
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>Preview</span>
                                    {cropDimensions && (
                                        <span className="tabular-nums">
                                            {cropDimensions.width} ×{" "}
                                            {cropDimensions.height} px
                                        </span>
                                    )}
                                </div>
                                <div className="flex h-28 items-center justify-center overflow-hidden bg-muted">
                                    <CropperPreview
                                        ref={previewRef}
                                        cropper={cropperRef}
                                        style={{
                                            maxWidth: "100%",
                                            maxHeight: "100%",
                                        }}
                                    />
                                </div>
                                {item?.width && item?.height && (
                                    <p className="text-xs text-muted-foreground">
                                        Original: {item.width} × {item.height} px
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={isProcessing}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleConfirm}
                        disabled={
                            !isValidName ||
                            !cropDimensions ||
                            isProcessing ||
                            isLoadingImage ||
                            Boolean(loadError)
                        }
                    >
                        {isProcessing ? "Creating variant…" : "Create variant"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
