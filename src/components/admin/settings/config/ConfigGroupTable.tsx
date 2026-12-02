import { ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import ConfigRow, { type ConfigRowProps } from "./ConfigRow";
import type { ConfigGroup } from "./configModel";

type RowActions = Pick<
    ConfigRowProps,
    "onCopy" | "onEdit" | "onDelete" | "onToggleBoolean"
>;

interface ConfigGroupTableProps extends RowActions {
    group: ConfigGroup;
    collapsed: boolean;
    onToggleCollapsed: (namespace: string) => void;
    copiedId: string | null;
    togglingKey: string | undefined;
}

export default function ConfigGroupTable({
    group,
    collapsed,
    onToggleCollapsed,
    copiedId,
    togglingKey,
    ...actions
}: ConfigGroupTableProps) {
    const { namespace, items } = group;

    return (
        <div className="space-y-2">
            <button
                type="button"
                className="flex w-full items-center gap-2 rounded px-1 py-0.5 text-left hover:bg-accent/60"
                onClick={() => onToggleCollapsed(namespace)}
                aria-expanded={!collapsed}
            >
                {collapsed ? (
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
                <span className="font-mono text-xs font-medium">
                    {namespace || "general"}
                </span>
                <Badge variant="secondary" className="text-[10px]">
                    {items.length}
                </Badge>
            </button>

            {!collapsed && (
                <div className="overflow-x-auto rounded-lg border">
                    <Table className="min-w-[56rem] table-fixed">
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[28%]">Key</TableHead>
                                <TableHead>Value</TableHead>
                                <TableHead className="w-24">Type</TableHead>
                                <TableHead className="w-[25%]">
                                    Description
                                </TableHead>
                                <TableHead className="w-28 text-right">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {items.map((config) => (
                                <ConfigRow
                                    key={config.id}
                                    config={config}
                                    namespace={namespace}
                                    copied={copiedId === config.id}
                                    toggling={togglingKey === config.key}
                                    {...actions}
                                />
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
        </div>
    );
}
