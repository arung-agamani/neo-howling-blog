import { useMemo, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import type { Config, ConfigType } from "@/hooks/api/useConfig";
import {
    ConfigTypeHint,
    ConfigTypePicker,
    ConfigValueEditor,
    validateConfigValue,
} from "../ConfigValueEditor";
import {
    EMPTY_FORM,
    MAX_DESCRIPTION_LENGTH,
    formFromConfig,
    validateKey,
    valueForType,
    type ConfigFormState,
} from "./configModel";

export type ConfigDialogMode = "create" | "edit";

export interface ConfigPayload {
    key: string;
    value: string;
    description: string;
    type: ConfigType;
}

interface ConfigFormBodyProps {
    mode: ConfigDialogMode;
    editing: Config | null;
    configs: Config[];
    isSaving: boolean;
    onSubmit: (payload: ConfigPayload) => void;
    onCancel: () => void;
}

/** Mounted only while the dialog is open, so the form state resets per open. */
function ConfigFormBody({
    mode,
    editing,
    configs,
    isSaving,
    onSubmit,
    onCancel,
}: ConfigFormBodyProps) {
    const [form, setForm] = useState<ConfigFormState>(
        editing ? formFromConfig(editing) : EMPTY_FORM,
    );
    const [touched, setTouched] = useState(false);

    const keyError = useMemo(
        () => validateKey(form.key, configs, editing),
        [form.key, configs, editing],
    );
    const valueError = useMemo(
        () => validateConfigValue(form.type, form.value),
        [form.type, form.value],
    );
    const descriptionError =
        form.description.length > MAX_DESCRIPTION_LENGTH
            ? `Description must be at most ${MAX_DESCRIPTION_LENGTH} characters.`
            : undefined;

    // Surface key problems while typing, not only after blur, so a disabled
    // Create button always explains itself.
    const showKeyError = Boolean(keyError) && (touched || form.key.length > 0);
    const formValid = !keyError && !valueError && !descriptionError;

    const patch = (changes: Partial<ConfigFormState>) =>
        setForm((current) => ({ ...current, ...changes }));

    const submit = () => {
        setTouched(true);
        if (!formValid) return;
        onSubmit({
            key: form.key.trim(),
            value: form.value,
            description: form.description.trim(),
            type: form.type,
        });
    };

    return (
        <>
            <DialogHeader>
                <DialogTitle>
                    {mode === "create"
                        ? "New configuration"
                        : "Edit configuration"}
                </DialogTitle>
                <DialogDescription>
                    {mode === "create"
                        ? "Keys are immutable once created; consumers read them by exact path."
                        : "The key cannot change. Create a new key and migrate consumers to rename."}
                </DialogDescription>
            </DialogHeader>

            <form
                id="config-form"
                className="space-y-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    submit();
                }}
            >
                <div className="space-y-2">
                    <Label htmlFor="config-key">Key</Label>
                    <Input
                        id="config-key"
                        value={form.key}
                        readOnly={mode === "edit"}
                        onChange={(event) => patch({ key: event.target.value })}
                        onBlur={() => setTouched(true)}
                        placeholder="editor.autosave.interval.ms"
                        className="font-mono"
                        aria-invalid={showKeyError ? true : undefined}
                    />
                    {mode === "edit" ? (
                        <p className="text-xs text-muted-foreground">
                            Immutable identifier.
                        </p>
                    ) : showKeyError ? (
                        <p className="text-xs text-destructive">{keyError}</p>
                    ) : (
                        <p className="text-xs text-muted-foreground">
                            Lowercase, dot-separated namespace. This is the
                            exact path code reads.
                        </p>
                    )}
                </div>

                <div className="space-y-2">
                    <Label>Type</Label>
                    <ConfigTypePicker
                        value={form.type}
                        onChange={(type) =>
                            patch({
                                type,
                                value: valueForType(type, form.value),
                            })
                        }
                    />
                    <ConfigTypeHint type={form.type} />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="config-value">Value</Label>
                    <ConfigValueEditor
                        type={form.type}
                        value={form.value}
                        onChange={(value) => patch({ value })}
                        idPrefix="config"
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="config-description">
                        Description{" "}
                        <span className="text-muted-foreground">
                            (optional)
                        </span>
                    </Label>
                    <Textarea
                        id="config-description"
                        value={form.description}
                        onChange={(event) =>
                            patch({ description: event.target.value })
                        }
                        rows={2}
                        placeholder="What this setting controls and who reads it"
                    />
                    {descriptionError && (
                        <p className="text-xs text-destructive">
                            {descriptionError}
                        </p>
                    )}
                </div>
            </form>

            <DialogFooter>
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button
                    type="submit"
                    form="config-form"
                    disabled={!formValid || isSaving}
                >
                    {mode === "create" ? "Create" : "Save"}
                </Button>
            </DialogFooter>
        </>
    );
}

export default function ConfigFormDialog({
    mode,
    ...body
}: Omit<ConfigFormBodyProps, "mode"> & { mode: ConfigDialogMode | null }) {
    return (
        <Dialog
            open={mode !== null}
            onOpenChange={(open) => {
                if (!open) body.onCancel();
            }}
        >
            <DialogContent className="sm:max-w-lg">
                {mode && <ConfigFormBody mode={mode} {...body} />}
            </DialogContent>
        </Dialog>
    );
}
