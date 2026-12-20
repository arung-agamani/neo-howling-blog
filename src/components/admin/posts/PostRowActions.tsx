import React, { useState } from "react";
import Link from "next/link";
import { publicPostPath } from "@/lib/diary";
import { Button } from "@/components/ui/button";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Edit, Eye, EyeOff, Send, Trash2, Undo2 } from "lucide-react";
import type { PostActionHandlers, Post } from "./types";

interface PostRowActionsProps extends PostActionHandlers {
    post: Post;
    busy?: boolean;
}

/** Per-post actions shared by the card and table layouts. */
export default function PostRowActions({
    post,
    busy = false,
    onTogglePublish,
    onRequestTrash,
    onRestore,
    onRequestPurge,
}: PostRowActionsProps) {
    const [confirmPurge, setConfirmPurge] = useState(false);
    const inTrash = Boolean(post.deletedAt);

    return (
        <div className="flex shrink-0 items-center gap-1">
            {!inTrash && (
                <>
                    <Button variant="ghost" size="sm" asChild>
                        <Link
                            href={
                                post.isPublished
                                    ? publicPostPath(post)
                                    : `/preview/${post.id}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`${post.isPublished ? "View" : "Preview"} ${post.title}`}
                            title={post.isPublished ? "View post" : "Preview draft"}
                        >
                            <Eye className="h-4 w-4" />
                        </Link>
                    </Button>
                    <Button variant="ghost" size="sm" asChild>
                        <Link
                            href={`/admin/main/editor?mode=post&id=${post.id}`}
                            aria-label={`Edit ${post.title}`}
                            title="Edit post"
                        >
                            <Edit className="h-4 w-4" />
                        </Link>
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => onTogglePublish(post)}
                        aria-label={
                            post.isPublished
                                ? `Unpublish ${post.title}`
                                : `Publish ${post.title}`
                        }
                        title={post.isPublished ? "Unpublish" : "Publish"}
                    >
                        {post.isPublished ? (
                            <EyeOff className="h-4 w-4" />
                        ) : (
                            <Send className="h-4 w-4" />
                        )}
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        disabled={busy}
                        onClick={() => onRequestTrash(post)}
                        aria-label={`Move ${post.title} to trash`}
                        title="Move to trash"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </>
            )}

            {inTrash && (
                <>
                    <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => onRestore(post)}
                        aria-label={`Restore ${post.title}`}
                        title="Restore from trash"
                    >
                        <Undo2 className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        disabled={busy}
                        onClick={() => setConfirmPurge(true)}
                        aria-label={`Delete ${post.title} permanently`}
                        title="Delete permanently"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </>
            )}

            <AlertDialog open={confirmPurge} onOpenChange={setConfirmPurge}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete “{post.title}” permanently?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            This cannot be undone. Restore it first if you only
                            want it off the public site.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => {
                                setConfirmPurge(false);
                                onRequestPurge(post);
                            }}
                        >
                            Delete forever
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
