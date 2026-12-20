"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import type { EmbedBlockProps, EmbedProvider } from "./embeds";

/** Asks for a URL, validates it with the provider, and inserts the embed. */
export default function InsertEmbedDialog({
    provider,
    open,
    onOpenChange,
    onInsert,
    onCloseAutoFocus,
}: {
    provider: EmbedProvider;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onInsert: (provider: EmbedProvider, props: EmbedBlockProps) => void;
    /** Where focus goes once the dialog has closed (Radix default: trigger). */
    onCloseAutoFocus?: (event: Event) => void;
}) {
    const [input, setInput] = useState("");
    const [touched, setTouched] = useState(false);

    useEffect(() => {
        if (!open) return;
        setInput("");
        setTouched(false);
    }, [open, provider]);

    const { dialog } = provider;
    const props = input.trim() ? provider.parse(input) : null;
    const error = props ? undefined : dialog.invalidMessage;
    const inputId = `embed-url-${provider.type}`;

    const submit = () => {
        if (props) onInsert(provider, props);
        else setTouched(true);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="sm:max-w-lg"
                onCloseAutoFocus={onCloseAutoFocus}
            >
                <DialogHeader>
                    <DialogTitle>{dialog.title}</DialogTitle>
                    <DialogDescription>{dialog.description}</DialogDescription>
                </DialogHeader>

                <form
                    className="space-y-2"
                    onSubmit={(event) => {
                        event.preventDefault();
                        submit();
                    }}
                >
                    <Label htmlFor={inputId}>{dialog.inputLabel}</Label>
                    <Input
                        id={inputId}
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        onBlur={() => setTouched(Boolean(input.trim()))}
                        placeholder={dialog.placeholder}
                        autoFocus
                        aria-invalid={touched && error ? true : undefined}
                    />
                    {touched && error ? (
                        <p className="text-xs text-destructive">{error}</p>
                    ) : (
                        <p className="text-xs text-muted-foreground">
                            {dialog.hint}
                        </p>
                    )}
                </form>

                {props && provider.renderPreview?.(props)}

                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>
                    <Button type="button" disabled={!props} onClick={submit}>
                        {dialog.submitLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
