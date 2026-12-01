import React from "react";
import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/utils/index";
import type { TagListProps } from "./TagsTable";

export default function TagsCardGrid({
    tags,
    selectedIds,
    onToggleSelect,
    onEdit,
    onDelete,
}: TagListProps) {
    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {tags.map((tag) => (
                <Card
                    key={tag.id}
                    className={cn(
                        "border-l-4",
                        selectedIds.has(tag.id) && "ring-2 ring-primary",
                    )}
                    style={{ borderLeftColor: tag.color ?? undefined }}
                >
                    <CardContent className="space-y-3 p-4">
                        <div className="flex items-start gap-2">
                            <Checkbox
                                className="mt-1"
                                aria-label={`Select ${tag.name}`}
                                checked={selectedIds.has(tag.id)}
                                onCheckedChange={() => onToggleSelect(tag)}
                            />
                            <Link
                                href={`/admin/main/tags/${encodeURIComponent(tag.name)}`}
                                className="min-w-0 flex-1 truncate font-semibold hover:underline"
                            >
                                {tag.name}
                            </Link>
                            <Badge variant={tag.count > 0 ? "default" : "outline"}>
                                {tag.count}
                            </Badge>
                        </div>
                        <p className="line-clamp-2 min-h-[2.5rem] text-sm text-muted-foreground">
                            {tag.description || "No description"}
                        </p>
                        {(tag.aliases?.length ?? 0) > 0 && (
                            <div className="flex flex-wrap gap-1">
                                {tag.aliases!.slice(0, 3).map((alias) => (
                                    <Badge key={alias} variant="secondary">
                                        {alias}
                                    </Badge>
                                ))}
                            </div>
                        )}
                        <div className="flex justify-end gap-1">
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
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
