import { Check, Copy, Edit, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { TableCell, TableRow } from "@/components/ui/table";
import type { Config } from "@/hooks/api/useConfig";
import { normalizeConfigType } from "../ConfigValueEditor";
import { leafOf, valuePreview } from "./configModel";

export interface ConfigRowProps {
    config: Config;
    namespace: string;
    copied: boolean;
    toggling: boolean;
    onCopy: (config: Config) => void;
    onEdit: (config: Config) => void;
    onDelete: (config: Config) => void;
    onToggleBoolean: (config: Config) => void;
}

export default function ConfigRow({
    config,
    namespace,
    copied,
    toggling,
    onCopy,
    onEdit,
    onDelete,
    onToggleBoolean,
}: ConfigRowProps) {
    const type = normalizeConfigType(config.type);
    const preview = valuePreview(config);
    const isOn = config.value === "true";

    return (
        <TableRow className="group">
            <TableCell className="align-top">
                <div className="flex items-center gap-1">
                    <span className="font-mono text-sm break-all">
                        <span className="text-muted-foreground">
                            {namespace && `${namespace}.`}
                        </span>
                        <span className="font-medium">
                            {leafOf(config.key, namespace)}
                        </span>
                    </span>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                        aria-label={`Copy key ${config.key}`}
                        onClick={() => onCopy(config)}
                    >
                        {copied ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                            <Copy className="h-3.5 w-3.5" />
                        )}
                    </Button>
                </div>
            </TableCell>
            <TableCell className="align-top">
                {type === "boolean" ? (
                    <div className="flex items-center gap-2">
                        <Switch
                            checked={isOn}
                            disabled={toggling}
                            onCheckedChange={() => onToggleBoolean(config)}
                            aria-label={`Toggle ${config.key}`}
                        />
                        <span className="font-mono text-xs text-muted-foreground">
                            {isOn ? "true" : "false"}
                        </span>
                    </div>
                ) : (
                    <span
                        className={`block max-w-md truncate font-mono text-xs ${
                            type === "json" && preview === "Invalid JSON"
                                ? "text-destructive"
                                : ""
                        }`}
                        title={config.value}
                    >
                        {preview}
                    </span>
                )}
            </TableCell>
            <TableCell className="align-top">
                <Badge
                    variant="outline"
                    className="font-mono text-[10px] uppercase"
                >
                    {type}
                </Badge>
            </TableCell>
            <TableCell className="align-top">
                <span
                    className="block max-w-xs truncate text-sm text-muted-foreground"
                    title={config.description}
                >
                    {config.description || "—"}
                </span>
            </TableCell>
            <TableCell className="text-right align-top">
                <div className="flex justify-end gap-1">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        aria-label={`Edit ${config.key}`}
                        onClick={() => onEdit(config)}
                    >
                        <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        aria-label={`Delete ${config.key}`}
                        onClick={() => onDelete(config)}
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            </TableCell>
        </TableRow>
    );
}
