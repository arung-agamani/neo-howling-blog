import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_MEDIA_UPLOAD_BYTES } from "@/constants";
import { Field, SectionHeading } from "./FormPrimitives";
import {
    BYTES_PER_MIB,
    COMMON_IMAGE_TYPES,
    SIZE_PRESETS_MIB,
    type UploadFieldControls,
} from "./uploadSettingsModel";

export default function AcceptedFilesSection({
    controls,
}: {
    controls: UploadFieldControls;
}) {
    const { draft, defaults, errors, setField, resetField, canResetField } =
        controls;
    const [mimeInput, setMimeInput] = useState("");

    const addMimeType = (mime: string) => {
        const value = mime.trim();
        if (!value || draft.allowedMimeTypes.includes(value)) return;
        setField("allowedMimeTypes", [...draft.allowedMimeTypes, value]);
        setMimeInput("");
    };

    const removeMimeType = (mime: string) =>
        setField(
            "allowedMimeTypes",
            draft.allowedMimeTypes.filter((current) => current !== mime),
        );

    const missingCommonTypes = COMMON_IMAGE_TYPES.filter(
        (type) => !draft.allowedMimeTypes.includes(type),
    );
    const sizeMib = Math.round(draft.maxBytes / BYTES_PER_MIB);

    return (
        <section>
            <SectionHeading
                title="Accepted files"
                description="Enforced server-side, so these limits hold regardless of what a client sends."
            />
            <div className="space-y-5">
                <Field
                    label="Maximum size"
                    htmlFor="upload-max-size"
                    showReset={canResetField("maxBytes")}
                    resetHint={`Reset to default (${Math.round(
                        defaults.maxBytes / BYTES_PER_MIB,
                    )} MiB)`}
                    onReset={() => resetField("maxBytes")}
                    error={errors.maxBytes}
                    hint="Larger files must be uploaded through the Media Library."
                >
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative w-40">
                            <Input
                                id="upload-max-size"
                                type="number"
                                min={1}
                                max={MAX_MEDIA_UPLOAD_BYTES / BYTES_PER_MIB}
                                value={Number.isFinite(sizeMib) ? sizeMib : ""}
                                onChange={(event) =>
                                    setField(
                                        "maxBytes",
                                        Math.round(
                                            Number(event.target.value || 0) *
                                                BYTES_PER_MIB,
                                        ),
                                    )
                                }
                                className="pr-12"
                            />
                            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
                                MiB
                            </span>
                        </div>
                        <div className="flex gap-1">
                            {SIZE_PRESETS_MIB.map((preset) => (
                                <Button
                                    key={preset}
                                    type="button"
                                    size="sm"
                                    variant={
                                        sizeMib === preset
                                            ? "secondary"
                                            : "ghost"
                                    }
                                    className="h-8 px-2 text-xs"
                                    onClick={() =>
                                        setField(
                                            "maxBytes",
                                            preset * BYTES_PER_MIB,
                                        )
                                    }
                                >
                                    {preset} MiB
                                </Button>
                            ))}
                        </div>
                    </div>
                </Field>

                <Field
                    label="Allowed types"
                    showReset={canResetField("allowedMimeTypes")}
                    resetHint="Reset to default (common image types)"
                    onReset={() => resetField("allowedMimeTypes")}
                    error={errors.allowedMimeTypes}
                >
                    <div className="flex flex-wrap gap-2">
                        {draft.allowedMimeTypes.length === 0 && (
                            <span className="text-xs text-destructive">
                                At least one type is required
                            </span>
                        )}
                        {draft.allowedMimeTypes.map((mime) => (
                            <Badge
                                key={mime}
                                variant="secondary"
                                className="gap-1 font-mono text-xs"
                            >
                                {mime}
                                <button
                                    type="button"
                                    aria-label={`Remove ${mime}`}
                                    onClick={() => removeMimeType(mime)}
                                >
                                    <Trash2 className="h-3 w-3" />
                                </button>
                            </Badge>
                        ))}
                    </div>
                    {missingCommonTypes.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1">
                            <span className="text-xs text-muted-foreground">
                                Quick add:
                            </span>
                            {missingCommonTypes.map((mime) => (
                                <button
                                    key={mime}
                                    type="button"
                                    onClick={() => addMimeType(mime)}
                                    className="rounded border px-1.5 py-0.5 font-mono text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
                                >
                                    {mime}
                                </button>
                            ))}
                        </div>
                    )}
                    <div className="flex gap-2">
                        <Input
                            value={mimeInput}
                            onChange={(event) => setMimeInput(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    addMimeType(mimeInput);
                                }
                            }}
                            placeholder="image/avif"
                            className="font-mono"
                        />
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => addMimeType(mimeInput)}
                            disabled={!mimeInput.trim()}
                        >
                            Add
                        </Button>
                    </div>
                </Field>
            </div>
        </section>
    );
}
