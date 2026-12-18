"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    getExpirationDate,
    type ExpirationPreset,
} from "@/lib/apiKeys/format";
import { useIsAdmin } from "@/hooks/api/useAuth";
import PermissionGrid from "./PermissionGrid";

export interface ApiKeyFormValues {
    name: string;
    description: string;
    scopes: string[];
    /** `undefined` leaves the current expiry untouched (edit only). */
    expiresAt: string | null | undefined;
}

type ExpiryChoice = Exclude<ExpirationPreset, "custom"> | "keep";

const EXPIRY_LABELS: Record<ExpiryChoice, string> = {
    "30d": "30 days",
    "90d": "90 days",
    "180d": "180 days",
    "365d": "1 year",
    never: "Never expires",
    keep: "Keep current expiry",
};

interface ApiKeyFormProps {
    initial?: Partial<Pick<ApiKeyFormValues, "name" | "description" | "scopes">>;
    /** Edit mode: offers "keep current expiry" and defaults to it. */
    editing?: boolean;
    submitLabel: string;
    isPending: boolean;
    onSubmit: (values: ApiKeyFormValues) => void;
    onCancel: () => void;
}

export default function ApiKeyForm({
    initial,
    editing = false,
    submitLabel,
    isPending,
    onSubmit,
    onCancel,
}: ApiKeyFormProps) {
    const isAdmin = useIsAdmin();
    const [name, setName] = useState(initial?.name ?? "");
    const [description, setDescription] = useState(initial?.description ?? "");
    const [scopes, setScopes] = useState<string[]>(initial?.scopes ?? []);
    const [expiry, setExpiry] = useState<ExpiryChoice>(
        editing ? "keep" : "90d",
    );

    const trimmed = name.trim();
    const valid = trimmed.length > 0 && trimmed.length <= 64 && scopes.length > 0;
    const durations: ExpiryChoice[] = ["30d", "90d", "180d", "365d"];
    // Only admins may issue keys that never expire.
    const choices: ExpiryChoice[] = [
        ...(editing ? (["keep"] as const) : []),
        ...durations,
        ...(isAdmin ? (["never"] as const) : []),
    ];

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        if (!valid) return;
        onSubmit({
            name: trimmed,
            description: description.trim(),
            scopes,
            expiresAt: expiry === "keep" ? undefined : getExpirationDate(expiry),
        });
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="api-key-name">Name</Label>
                <Input
                    id="api-key-name"
                    value={name}
                    maxLength={64}
                    placeholder="e.g. ShareX on my desktop"
                    onChange={(e) => setName(e.target.value)}
                    disabled={isPending}
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="api-key-description">Description</Label>
                <Textarea
                    id="api-key-description"
                    value={description}
                    maxLength={256}
                    rows={2}
                    placeholder="Optional"
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={isPending}
                />
            </div>
            <div className="space-y-2">
                <Label>Expiration</Label>
                <Select
                    value={expiry}
                    onValueChange={(v) => setExpiry(v as ExpiryChoice)}
                    disabled={isPending}
                >
                    <SelectTrigger>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {choices.map((choice) => (
                            <SelectItem key={choice} value={choice}>
                                {EXPIRY_LABELS[choice]}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <Label>Permissions</Label>
                <PermissionGrid
                    value={scopes}
                    onChange={setScopes}
                    disabled={isPending}
                />
                {scopes.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                        Select at least one permission.
                    </p>
                )}
            </div>
            <div className="flex justify-end gap-2">
                <Button
                    type="button"
                    variant="outline"
                    onClick={onCancel}
                    disabled={isPending}
                >
                    Cancel
                </Button>
                <Button type="submit" disabled={!valid || isPending}>
                    {isPending ? "Saving..." : submitLabel}
                </Button>
            </div>
        </form>
    );
}
