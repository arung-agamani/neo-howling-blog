"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useDeleteTag, useTag } from "@/hooks/api/useTags";
import TagDetailHeader from "@/components/admin/tags/TagDetailHeader";
import TagPostsList from "@/components/admin/tags/TagPostsList";
import EditTagDialog from "@/components/admin/tags/EditTagDialog";
import DeleteTagDialog from "@/components/admin/tags/DeleteTagDialog";
import type { Tag } from "@/types";

export default function TagDetailPage({
    params,
}: {
    params: Promise<{ name: string }>;
}) {
    const { name: rawName } = use(params);
    const name = decodeURIComponent(rawName);
    const router = useRouter();
    const { toast } = useToast();

    const { data: tag, isLoading, error } = useTag(name);
    const deleteTag = useDeleteTag();
    const [editing, setEditing] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);

    if (isLoading) {
        return (
            <div className="flex-1 space-y-6 p-6">
                <Skeleton className="h-9 w-64" />
                <Skeleton className="h-24" />
                <Skeleton className="h-64" />
            </div>
        );
    }

    if (error || !tag) {
        return (
            <div className="flex-1 space-y-4 p-6">
                <Card>
                    <CardContent className="space-y-2 p-6">
                        <p className="font-semibold">Tag not found</p>
                        <p className="text-sm text-muted-foreground">
                            {error?.message ?? `No tag named “${name}”.`}
                        </p>
                        <Button asChild variant="outline">
                            <Link href="/admin/main/tags">Back to tags</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    // The detail payload is a superset of Tag; the dialogs only need the Tag fields.
    const asTag: Tag = { ...tag, posts: tag.posts.map((post) => post.id) };

    const handleDelete = async () => {
        try {
            const result = await deleteTag.mutateAsync(tag.name);
            toast({ title: "Tag deleted", description: result.message });
            router.push("/admin/main/tags");
        } catch (deleteError) {
            toast({
                title: "Could not delete the tag",
                description:
                    deleteError instanceof Error
                        ? deleteError.message
                        : undefined,
                variant: "destructive",
            });
            setConfirmDelete(false);
        }
    };

    return (
        <div className="flex-1 space-y-6 p-6">
            <TagDetailHeader
                tag={tag}
                onEdit={() => setEditing(true)}
                onDelete={() => setConfirmDelete(true)}
            />
            <TagPostsList posts={tag.posts} />

            <EditTagDialog
                tag={editing ? asTag : null}
                onOpenChange={(open) => {
                    if (!open) setEditing(false);
                }}
                onRequestDelete={() => {
                    setEditing(false);
                    setConfirmDelete(true);
                }}
                onRenamed={(newName) =>
                    router.replace(
                        `/admin/main/tags/${encodeURIComponent(newName)}`,
                    )
                }
            />

            <DeleteTagDialog
                tags={confirmDelete ? [asTag] : []}
                isDeleting={deleteTag.isPending}
                onConfirm={handleDelete}
                onCancel={() => setConfirmDelete(false)}
            />
        </div>
    );
}
