"use client";

import { useMemo, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
    useConfigs,
    useCreateConfig,
    useDeleteConfig,
    useUpdateConfig,
} from "@/hooks/api/useConfig";
import type { Config } from "@/hooks/api/useConfig";
import ConfigFormDialog, {
    type ConfigDialogMode,
    type ConfigPayload,
} from "./config/ConfigFormDialog";
import ConfigGroupTable from "./config/ConfigGroupTable";
import { ConfigToolbar, NoConfigs, NoMatches } from "./config/ConfigToolbar";
import DeleteConfigDialog from "./config/DeleteConfigDialog";
import {
    errorMessage,
    filterConfigs,
    groupConfigs,
    type TypeFilter,
} from "./config/configModel";

export default function ConfigManagement() {
    const { toast } = useToast();
    const { data, isLoading, error, refetch } = useConfigs();
    const createMutation = useCreateConfig();
    const updateMutation = useUpdateConfig();
    const deleteMutation = useDeleteConfig();

    const [search, setSearch] = useState("");
    const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
    const [collapsed, setCollapsed] = useState<Record<string, true>>({});
    const [copiedId, setCopiedId] = useState<string | null>(null);

    const [dialogMode, setDialogMode] = useState<ConfigDialogMode | null>(null);
    const [editing, setEditing] = useState<Config | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Config | null>(null);

    const configs = useMemo(() => data?.data ?? [], [data]);
    const filtered = useMemo(
        () => filterConfigs(configs, search, typeFilter),
        [configs, search, typeFilter],
    );
    const groups = useMemo(() => groupConfigs(filtered), [filtered]);

    const openCreate = () => {
        setEditing(null);
        setDialogMode("create");
    };

    const openEdit = (config: Config) => {
        setEditing(config);
        setDialogMode("edit");
    };

    const closeDialog = () => {
        setDialogMode(null);
        setEditing(null);
    };

    const toggleCollapsed = (namespace: string) =>
        setCollapsed((current) => {
            const next = { ...current };
            if (next[namespace]) delete next[namespace];
            else next[namespace] = true;
            return next;
        });

    const handleSubmit = async (payload: ConfigPayload) => {
        const creating = dialogMode === "create";
        try {
            if (creating) {
                await createMutation.mutateAsync(payload);
                toast({ title: `Created ${payload.key}` });
            } else {
                await updateMutation.mutateAsync(payload);
                toast({ title: `Updated ${payload.key}` });
            }
            closeDialog();
        } catch (mutationError) {
            toast({
                title: creating
                    ? "Failed to create configuration"
                    : "Failed to update configuration",
                description: errorMessage(mutationError),
                variant: "destructive",
            });
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        try {
            await deleteMutation.mutateAsync(deleteTarget.id);
            toast({
                title: `Deleted ${deleteTarget.key}`,
                description:
                    "Anything still reading this key will fall back to its own default.",
            });
            setDeleteTarget(null);
        } catch (mutationError) {
            toast({
                title: "Failed to delete configuration",
                description: errorMessage(mutationError),
                variant: "destructive",
            });
        }
    };

    const toggleBoolean = (config: Config) => {
        const next = config.value === "true" ? "false" : "true";
        updateMutation.mutate(
            {
                key: config.key,
                value: next,
                description: config.description ?? "",
                type: "boolean",
            },
            {
                onSuccess: () => toast({ title: `${config.key} set to ${next}` }),
                onError: (mutationError) =>
                    toast({
                        title: "Failed to update value",
                        description: errorMessage(mutationError),
                        variant: "destructive",
                    }),
            },
        );
    };

    const copyKey = async (config: Config) => {
        try {
            await navigator.clipboard.writeText(config.key);
            setCopiedId(config.id);
            setTimeout(() => setCopiedId(null), 1500);
        } catch {
            toast({
                title: "Copy failed",
                description: "Clipboard access was denied.",
                variant: "destructive",
            });
        }
    };

    if (isLoading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-64 w-full" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="space-y-3 rounded-lg border border-dashed p-8 text-center">
                <AlertCircle className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                    Failed to load configurations.
                </p>
                <Button variant="outline" size="sm" onClick={() => refetch()}>
                    Retry
                </Button>
            </div>
        );
    }

    const togglingKey = updateMutation.isPending
        ? updateMutation.variables?.key
        : undefined;

    return (
        <div className="space-y-4">
            <ConfigToolbar
                search={search}
                onSearchChange={setSearch}
                typeFilter={typeFilter}
                onTypeFilterChange={setTypeFilter}
                onCreate={openCreate}
            />

            <p className="text-xs text-muted-foreground">
                {filtered.length === configs.length
                    ? `${configs.length} configuration${configs.length === 1 ? "" : "s"}`
                    : `${filtered.length} of ${configs.length} shown`}
            </p>

            {configs.length === 0 && <NoConfigs onCreate={openCreate} />}

            {configs.length > 0 && filtered.length === 0 && (
                <NoMatches
                    onClear={() => {
                        setSearch("");
                        setTypeFilter("all");
                    }}
                />
            )}

            {groups.map((group) => (
                <ConfigGroupTable
                    key={group.namespace || "__general"}
                    group={group}
                    collapsed={Boolean(collapsed[group.namespace])}
                    onToggleCollapsed={toggleCollapsed}
                    copiedId={copiedId}
                    togglingKey={togglingKey}
                    onCopy={copyKey}
                    onEdit={openEdit}
                    onDelete={setDeleteTarget}
                    onToggleBoolean={toggleBoolean}
                />
            ))}

            <ConfigFormDialog
                mode={dialogMode}
                editing={editing}
                configs={configs}
                isSaving={createMutation.isPending || updateMutation.isPending}
                onSubmit={(payload) => void handleSubmit(payload)}
                onCancel={closeDialog}
            />

            <DeleteConfigDialog
                target={deleteTarget}
                isDeleting={deleteMutation.isPending}
                onClose={() => setDeleteTarget(null)}
                onConfirm={() => void handleDelete()}
            />
        </div>
    );
}
