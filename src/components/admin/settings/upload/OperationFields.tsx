import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PostProcessingOperation } from "@/services/AssetService";
import { selectClass } from "./FormPrimitives";
import { FIT_LABEL } from "./uploadSettingsModel";

function QualityInput({
    value,
    onChange,
}: {
    value?: number;
    onChange: (value: number | undefined) => void;
}) {
    return (
        <div className="relative w-32">
            <Input
                type="number"
                min={1}
                max={100}
                placeholder="default"
                value={value ?? ""}
                onChange={(event) =>
                    onChange(
                        event.target.value
                            ? Number(event.target.value)
                            : undefined,
                    )
                }
                className="h-9 pr-8"
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
                %
            </span>
        </div>
    );
}

export default function OperationFields({
    operation,
    onChange,
}: {
    operation: PostProcessingOperation;
    onChange: (next: PostProcessingOperation) => void;
}) {
    if (operation.type === "resize") {
        return (
            <div className="space-y-2">
                <div className="grid grid-cols-2 gap-3 sm:max-w-md">
                    <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">
                            Width (px)
                        </Label>
                        <Input
                            type="number"
                            min={1}
                            placeholder="auto"
                            value={operation.config.width ?? ""}
                            onChange={(event) =>
                                onChange({
                                    ...operation,
                                    config: {
                                        ...operation.config,
                                        width: event.target.value
                                            ? Number(event.target.value)
                                            : undefined,
                                    },
                                })
                            }
                            className="h-9"
                        />
                    </div>
                    <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">
                            Height (px)
                        </Label>
                        <Input
                            type="number"
                            min={1}
                            placeholder="auto"
                            value={operation.config.height ?? ""}
                            onChange={(event) =>
                                onChange({
                                    ...operation,
                                    config: {
                                        ...operation.config,
                                        height: event.target.value
                                            ? Number(event.target.value)
                                            : undefined,
                                    },
                                })
                            }
                            className="h-9"
                        />
                    </div>
                </div>
                <p className="text-xs text-muted-foreground">
                    Leave one dimension empty to preserve the aspect ratio.
                </p>
                <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                        Fit
                    </Label>
                    <select
                        className={selectClass}
                        value={operation.config.fit ?? ""}
                        onChange={(event) =>
                            onChange({
                                ...operation,
                                config: {
                                    ...operation.config,
                                    fit: (event.target.value || undefined) as
                                        | "cover"
                                        | "contain"
                                        | "fill"
                                        | "inside"
                                        | "outside"
                                        | undefined,
                                },
                            })
                        }
                    >
                        <option value="">Default</option>
                        {Object.entries(FIT_LABEL).map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
        );
    }

    if (operation.type === "compress") {
        return (
            <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                    Quality
                </Label>
                <QualityInput
                    value={operation.config.quality}
                    onChange={(quality) =>
                        onChange({
                            ...operation,
                            config: { ...operation.config, quality },
                        })
                    }
                />
            </div>
        );
    }

    return (
        <div className="space-y-2">
            <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Format</Label>
                <select
                    className={selectClass}
                    value={operation.config.format}
                    onChange={(event) =>
                        onChange({
                            ...operation,
                            config: {
                                ...operation.config,
                                format: event.target.value as
                                    | "jpeg"
                                    | "png"
                                    | "webp"
                                    | "avif",
                            },
                        })
                    }
                >
                    <option value="jpeg">JPEG</option>
                    <option value="png">PNG</option>
                    <option value="webp">WebP</option>
                    <option value="avif">AVIF</option>
                </select>
            </div>
            <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                    Quality
                </Label>
                <QualityInput
                    value={operation.config.quality}
                    onChange={(quality) =>
                        onChange({
                            ...operation,
                            config: { ...operation.config, quality },
                        })
                    }
                />
            </div>
        </div>
    );
}
