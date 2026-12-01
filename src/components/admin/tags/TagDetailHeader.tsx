import React from "react";
import Link from "next/link";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { TagDetail } from "@/hooks/api/useTags";

interface TagDetailHeaderProps {
    tag: TagDetail;
    onEdit: () => void;
    onDelete: () => void;
}

export default function TagDetailHeader({
    tag,
    onEdit,
    onDelete,
}: TagDetailHeaderProps) {
    const stats = [
        { label: "Posts", value: tag.stats?.totalPosts ?? tag.count },
        { label: "Published", value: tag.stats?.publishedPosts ?? 0 },
        { label: "Drafts", value: tag.stats?.draftPosts ?? 0 },
        { label: "In trash", value: tag.stats?.deletedPosts ?? 0 },
    ];

    return (
        <div className="space-y-4">
            <Button asChild variant="ghost" size="sm" className="-ml-3">
                <Link href="/admin/main/tags">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    All tags
                </Link>
            </Button>

            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                    <h1 className="flex items-center gap-3 text-3xl font-bold">
                        <span
                            className="h-5 w-5 rounded-full border"
                            style={{
                                backgroundColor: tag.color ?? "transparent",
                            }}
                        />
                        {tag.name}
                        {tag.count === 0 && (
                            <Badge variant="outline">Unused</Badge>
                        )}
                    </h1>
                    <p className="text-muted-foreground">
                        {tag.description || "No description"}
                    </p>
                    {(tag.aliases?.length ?? 0) > 0 && (
                        <div className="flex flex-wrap items-center gap-1 pt-1">
                            <span className="text-sm text-muted-foreground">
                                Aliases:
                            </span>
                            {tag.aliases!.map((alias) => (
                                <Badge key={alias} variant="secondary">
                                    {alias}
                                </Badge>
                            ))}
                        </div>
                    )}
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={onEdit}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                    </Button>
                    <Button
                        variant="outline"
                        className="text-destructive"
                        onClick={onDelete}
                    >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {stats.map(({ label, value }) => (
                    <Card key={label}>
                        <CardContent className="p-4">
                            <p className="text-sm font-medium">{label}</p>
                            <p className="text-2xl font-bold tabular-nums">
                                {value}
                            </p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {tag.relatedTags && tag.relatedTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-muted-foreground">
                        Often used with:
                    </span>
                    {tag.relatedTags.map((related) => (
                        <Link
                            key={related.name}
                            href={`/admin/main/tags/${encodeURIComponent(related.name)}`}
                        >
                            <Badge variant="outline" className="hover:bg-accent">
                                {related.name} · {related.coOccurrences}
                            </Badge>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
