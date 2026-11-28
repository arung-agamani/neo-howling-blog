"use client";

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
    ImageFormat,
    MediaItem,
    ResizeFit,
    VariantPreset,
} from "@/types/media";
import { formatDimensions, formatFileSize } from "@/lib/media/format";

const VARIANT_PRESETS: VariantPreset[] = [
    "thumbnail",
    "medium",
    "medium_large",
    "large",
    "2048x2048",
];

const VARIANT_LABELS: Record<VariantPreset, string> = {
    thumbnail: "Thumbnail (150×150)",
    medium: "Medium (300×300)",
    medium_large: "Medium Large (768px)",
    large: "Large (1024×1024)",
    "2048x2048": "2K (2048×2048)",
};

function Warning({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{children}</span>
        </div>
    );
}

interface ResizeDialogProps {
    open: boolean;
    item: MediaItem | null;
    onOpenChange: (open: boolean) => void;
    onResize: (
        width?: number,
        height?: number,
        fit?: ResizeFit,
    ) => Promise<void>;
    disabled?: boolean;
}

export function ResizeMediaDialog({
    open,
    item,
    onOpenChange,
    onResize,
    disabled = false,
}: ResizeDialogProps) {
    const [width, setWidth] = useState("");
    const [height, setHeight] = useState("");
    const [fit, setFit] = useState<ResizeFit>("inside");

    useEffect(() => {
        if (!open) return;
        setWidth("");
        setHeight("");
        setFit("inside");
    }, [open]);

    const submit = async () => {
        const parsedWidth = width ? Number(width) : undefined;
        const parsedHeight = height ? Number(height) : undefined;
        if (!parsedWidth && !parsedHeight) return;
        await onResize(parsedWidth, parsedHeight, fit);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>Resize image</DialogTitle>
                    <DialogDescription>
                        Current size: {item ? formatDimensions(item) : "—"}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="media-resize-width">Width (px)</Label>
                            <Input
                                id="media-resize-width"
                                type="number"
                                min={1}
                                value={width}
                                onChange={(event) =>
                                    setWidth(event.target.value)
                                }
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="media-resize-height">
                                Height (px)
                            </Label>
                            <Input
                                id="media-resize-height"
                                type="number"
                                min={1}
                                value={height}
                                onChange={(event) =>
                                    setHeight(event.target.value)
                                }
                            />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label>Fit mode</Label>
                        <Select
                            value={fit}
                            onValueChange={(value) =>
                                setFit(value as ResizeFit)
                            }
                        >
                            <SelectTrigger aria-label="Fit mode">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="inside">
                                    Inside (maintain aspect ratio)
                                </SelectItem>
                                <SelectItem value="cover">
                                    Cover (crop to fit)
                                </SelectItem>
                                <SelectItem value="contain">
                                    Contain (letterbox)
                                </SelectItem>
                                <SelectItem value="fill">
                                    Fill (may distort)
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <Warning>This will modify the original image.</Warning>
                </div>
                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() => void submit()}
                        disabled={disabled || (!width && !height)}
                    >
                        Resize
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

interface OptimizeDialogProps {
    open: boolean;
    item: MediaItem | null;
    onOpenChange: (open: boolean) => void;
    onOptimize: (quality?: number) => Promise<void>;
    disabled?: boolean;
}

export function OptimizeMediaDialog({
    open,
    item,
    onOpenChange,
    onOptimize,
    disabled = false,
}: OptimizeDialogProps) {
    const [quality, setQuality] = useState(85);

    useEffect(() => {
        if (open) setQuality(85);
    }, [open]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>Optimize image</DialogTitle>
                    <DialogDescription>
                        Current size:{" "}
                        {item ? formatFileSize(item.fileSize) : "—"}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                            <Label>Quality</Label>
                            <span className="tabular-nums text-muted-foreground">
                                {quality}%
                            </span>
                        </div>
                        <Slider
                            value={[quality]}
                            min={1}
                            max={100}
                            step={1}
                            onValueChange={(value) => setQuality(value[0])}
                            aria-label="Optimization quality"
                        />
                        <p className="text-xs text-muted-foreground">
                            Lower quality means a smaller file. 80–90 is
                            recommended.
                        </p>
                    </div>
                    <Warning>This will modify the original image.</Warning>
                </div>
                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() => void onOptimize(quality).then(() => onOpenChange(false))}
                        disabled={disabled}
                    >
                        Optimize
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

interface ConvertDialogProps {
    open: boolean;
    item: MediaItem | null;
    onOpenChange: (open: boolean) => void;
    onConvert: (format: ImageFormat, quality?: number) => Promise<void>;
    disabled?: boolean;
}

export function ConvertMediaDialog({
    open,
    item,
    onOpenChange,
    onConvert,
    disabled = false,
}: ConvertDialogProps) {
    const [format, setFormat] = useState<ImageFormat>("webp");
    const [quality, setQuality] = useState(85);

    useEffect(() => {
        if (!open) return;
        setFormat("webp");
        setQuality(85);
    }, [open]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>Convert format</DialogTitle>
                    <DialogDescription>
                        Current type: {item?.mimeType ?? "—"}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                    <div className="space-y-1.5">
                        <Label>Target format</Label>
                        <Select
                            value={format}
                            onValueChange={(value) =>
                                setFormat(value as ImageFormat)
                            }
                        >
                            <SelectTrigger aria-label="Target format">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="jpeg">
                                    JPEG (best for photos)
                                </SelectItem>
                                <SelectItem value="png">
                                    PNG (lossless, transparency)
                                </SelectItem>
                                <SelectItem value="webp">
                                    WebP (modern, smaller)
                                </SelectItem>
                                <SelectItem value="avif">
                                    AVIF (best compression)
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                            <Label>Quality</Label>
                            <span className="tabular-nums text-muted-foreground">
                                {quality}%
                            </span>
                        </div>
                        <Slider
                            value={[quality]}
                            min={1}
                            max={100}
                            step={1}
                            onValueChange={(value) => setQuality(value[0])}
                            aria-label="Conversion quality"
                        />
                    </div>
                    <Warning>This will replace the original file.</Warning>
                </div>
                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() =>
                            void onConvert(format, quality).then(() =>
                                onOpenChange(false),
                            )
                        }
                        disabled={disabled}
                    >
                        Convert
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

interface GenerateVariantsDialogProps {
    open: boolean;
    item: MediaItem | null;
    onOpenChange: (open: boolean) => void;
    onGenerate: (presets?: VariantPreset[]) => Promise<void>;
    disabled?: boolean;
}

export function GenerateVariantsDialog({
    open,
    item,
    onOpenChange,
    onGenerate,
    disabled = false,
}: GenerateVariantsDialogProps) {
    const [selected, setSelected] = useState<VariantPreset[]>([
        "thumbnail",
        "medium",
        "large",
    ]);

    useEffect(() => {
        if (!open) return;
        setSelected(["thumbnail", "medium", "large"]);
    }, [open]);

    const toggle = (preset: VariantPreset, checked: boolean) => {
        setSelected((current) =>
            checked
                ? [...current, preset]
                : current.filter((entry) => entry !== preset),
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>Generate variants</DialogTitle>
                    <DialogDescription>
                        Choose the image size presets to generate
                        {item ? ` for ${item.filename}` : ""}.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-2">
                    {VARIANT_PRESETS.map((preset) => (
                        <label
                            key={preset}
                            className="flex cursor-pointer items-center gap-2 text-sm"
                        >
                            <Checkbox
                                checked={selected.includes(preset)}
                                onCheckedChange={(checked) =>
                                    toggle(preset, checked === true)
                                }
                            />
                            {VARIANT_LABELS[preset]}
                        </label>
                    ))}
                </div>
                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() =>
                            void onGenerate(selected).then(() =>
                                onOpenChange(false),
                            )
                        }
                        disabled={disabled || selected.length === 0}
                    >
                        Generate
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
