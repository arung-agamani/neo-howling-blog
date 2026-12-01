import React from "react";
import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import type { Tag } from "@/types";

export interface TagListProps {
    tags: Tag[];
    selectedIds: Set<string>;
    onToggleSelect: (tag: Tag) => void;
    onEdit: (tag: Tag) => void;
    onDelete: (tag: Tag) => void;
}

interface TagsTableProps extends TagListProps {
    onToggleAll: (checked: boolean) => void;
}

export default function TagsTable({
    tags,
    selectedIds,
    onToggleSelect,
    onToggleAll,
    onEdit,
    onDelete,
}: TagsTableProps) {
    const allSelected = tags.length > 0 && tags.every((t) => selectedIds.has(t.id));
    const someSelected = !allSelected && tags.some((t) => selectedIds.has(t.id));

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-10">
                            <Checkbox
                                aria-label="Select all tags"
                                checked={
                                    allSelected
                                        ? true
                                        : someSelected
                                          ? "indeterminate"
                                          : false
                                }
                                onCheckedChange={(checked) =>
                                    onToggleAll(checked === true)
                                }
                            />
                        </TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead className="hidden md:table-cell">
                            Description
                        </TableHead>
                        <TableHead className="hidden lg:table-cell">
                            Aliases
                        </TableHead>
                        <TableHead className="text-right">Posts</TableHead>
                        <TableHead className="w-24 text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {tags.map((tag) => (
                        <TableRow
                            key={tag.id}
                            data-state={
                                selectedIds.has(tag.id) ? "selected" : undefined
                            }
                        >
                            <TableCell>
                                <Checkbox
                                    aria-label={`Select ${tag.name}`}
                                    checked={selectedIds.has(tag.id)}
                                    onCheckedChange={() => onToggleSelect(tag)}
                                />
                            </TableCell>
                            <TableCell>
                                <Link
                                    href={`/admin/main/tags/${encodeURIComponent(tag.name)}`}
                                    className="inline-flex items-center gap-2 font-medium hover:underline"
                                >
                                    <span
                                        className="h-3 w-3 rounded-full border"
                                        style={{
                                            backgroundColor:
                                                tag.color ?? "transparent",
                                        }}
                                    />
                                    {tag.name}
                                </Link>
                            </TableCell>
                            <TableCell className="hidden max-w-xs truncate text-muted-foreground md:table-cell">
                                {tag.description || "—"}
                            </TableCell>
                            <TableCell className="hidden lg:table-cell">
                                <div className="flex flex-wrap gap-1">
                                    {(tag.aliases ?? []).slice(0, 3).map((a) => (
                                        <Badge key={a} variant="secondary">
                                            {a}
                                        </Badge>
                                    ))}
                                    {(tag.aliases?.length ?? 0) > 3 && (
                                        <Badge variant="outline">
                                            +{(tag.aliases?.length ?? 0) - 3}
                                        </Badge>
                                    )}
                                </div>
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                                {tag.count}
                            </TableCell>
                            <TableCell className="text-right">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Edit ${tag.name}`}
                                    onClick={() => onEdit(tag)}
                                >
                                    <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Delete ${tag.name}`}
                                    onClick={() => onDelete(tag)}
                                >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
