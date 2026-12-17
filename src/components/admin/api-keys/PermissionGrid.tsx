"use client";

import React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useCurrentUser } from "@/hooks/api/useAuth";
import {
    ALL_SCOPE,
    API_KEY_RESOURCES,
    roleMeets,
} from "@/lib/apiKeys/permissions";
import type { TUserRoles } from "@/types";

const PRESETS: { label: string; scopes: string[] }[] = [
    { label: "ShareX uploader", scopes: ["sharex:upload"] },
    {
        label: "Content read-only",
        scopes: [
            "posts:read",
            "tags:read",
            "media:read",
            "assets:read",
            "users:read",
        ],
    },
    { label: "Analytics read", scopes: ["analytics:read"] },
];

interface PermissionGridProps {
    value: string[];
    onChange: (scopes: string[]) => void;
    disabled?: boolean;
}

// Scopes are stored as `*`, `resource:*` or `resource:action`. A resource-level
// "all" toggle stores `resource:*`; unchecking one action then expands it.
export default function PermissionGrid({
    value,
    onChange,
    disabled = false,
}: PermissionGridProps) {
    const { data: user } = useCurrentUser();
    const role = user?.role as TUserRoles | undefined;
    const isAdmin = role === "admin";
    const full = value.includes(ALL_SCOPE);
    const maxActions = Math.max(
        ...API_KEY_RESOURCES.map((r) => r.actions.length),
    );

    const setResource = (resource: string, next: string[]) => {
        const rest = value.filter((s) => !s.startsWith(`${resource}:`));
        onChange([...rest, ...next]);
    };

    const toggleAction = (
        resource: (typeof API_KEY_RESOURCES)[number],
        action: string,
        checked: boolean,
    ) => {
        const all = value.includes(`${resource.resource}:*`);
        const current = all
            ? resource.actions.map((a) => a.action)
            : resource.actions
                  .map((a) => a.action)
                  .filter((a) => value.includes(`${resource.resource}:${a}`));
        const next = checked
            ? [...current, action]
            : current.filter((a) => a !== action);
        const unique = Array.from(new Set(next));
        setResource(
            resource.resource,
            unique.length === resource.actions.length
                ? [`${resource.resource}:*`]
                : unique.map((a) => `${resource.resource}:${a}`),
        );
    };

    const toggleAll = (resource: string, checked: boolean) =>
        setResource(resource, checked ? [`${resource}:*`] : []);

    const applyPreset = (scopes: string[]) => {
        onChange(
            scopes.filter((scope) => {
                const res = API_KEY_RESOURCES.find(
                    (r) => r.resource === scope.split(":")[0],
                );
                return !res || roleMeets(role, res.minRole);
            }),
        );
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted-foreground">Presets:</span>
                {PRESETS.map((preset) => (
                    <Button
                        key={preset.label}
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={disabled}
                        onClick={() => applyPreset(preset.scopes)}
                    >
                        {preset.label}
                    </Button>
                ))}
            </div>

            {isAdmin && (
                <div className="flex items-center justify-between rounded-md border p-3">
                    <div>
                        <Label htmlFor="api-key-full-access">Full access</Label>
                        <p className="text-xs text-muted-foreground">
                            Grants every permission, including future ones.
                        </p>
                    </div>
                    <Switch
                        id="api-key-full-access"
                        checked={full}
                        disabled={disabled}
                        onCheckedChange={(checked) =>
                            onChange(checked ? [ALL_SCOPE] : [])
                        }
                    />
                </div>
            )}

            <div className="overflow-x-auto rounded-md border">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b bg-muted/50 text-left">
                            <th className="p-2 font-medium">Resource</th>
                            <th className="p-2 text-center font-medium">
                                All
                            </th>
                            {Array.from({ length: maxActions }, (_, i) => (
                                <th key={i} className="p-2" />
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {API_KEY_RESOURCES.map((resource) => {
                            const allowed = roleMeets(role, resource.minRole);
                            const locked = disabled || full || !allowed;
                            const all =
                                full ||
                                value.includes(`${resource.resource}:*`);
                            return (
                                <tr
                                    key={resource.resource}
                                    className="border-b last:border-0"
                                >
                                    <td className="p-2">
                                        <div className="font-medium">
                                            {resource.label}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {allowed
                                                ? resource.description
                                                : `Requires ${resource.minRole} role`}
                                        </div>
                                    </td>
                                    <td className="p-2 text-center">
                                        <Checkbox
                                            aria-label={`${resource.label}: all`}
                                            checked={all}
                                            disabled={locked}
                                            onCheckedChange={(checked) =>
                                                toggleAll(
                                                    resource.resource,
                                                    checked === true,
                                                )
                                            }
                                        />
                                    </td>
                                    {Array.from(
                                        { length: maxActions },
                                        (_, i) => {
                                            const action = resource.actions[i];
                                            if (!action)
                                                return <td key={i} className="p-2" />;
                                            return (
                                                <td key={i} className="p-2">
                                                    <label
                                                        className="flex items-center gap-2"
                                                        title={
                                                            action.description
                                                        }
                                                    >
                                                        <Checkbox
                                                            checked={
                                                                all ||
                                                                value.includes(
                                                                    `${resource.resource}:${action.action}`,
                                                                )
                                                            }
                                                            disabled={locked}
                                                            onCheckedChange={(
                                                                checked,
                                                            ) =>
                                                                toggleAction(
                                                                    resource,
                                                                    action.action,
                                                                    checked ===
                                                                        true,
                                                                )
                                                            }
                                                        />
                                                        {action.label}
                                                    </label>
                                                </td>
                                            );
                                        },
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
