import Link from "next/link";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import type { Snippet } from "@/hooks/api/useSnippets";
import { V1_SNIPPET_EDITOR_PATH } from "@/components/admin/editor/constants";

const dateFormat = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
});

export default function SnippetsTable({
    snippets,
    onDelete,
}: {
    snippets: Snippet[];
    onDelete: (snippet: Snippet) => void;
}) {
    return (
        <div className="overflow-x-auto rounded-lg border">
            <Table className="min-w-[44rem]">
                <TableHeader>
                    <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead className="w-24">Type</TableHead>
                        <TableHead className="w-32">Posted</TableHead>
                        <TableHead className="w-32">Updated</TableHead>
                        <TableHead className="w-32 text-right">
                            Actions
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {snippets.map((snippet) => (
                        <TableRow key={snippet.id}>
                            <TableCell className="align-top">
                                <p className="font-medium">{snippet.title}</p>
                                {snippet.description && (
                                    <p className="line-clamp-2 text-sm text-muted-foreground">
                                        {snippet.description}
                                    </p>
                                )}
                                <p className="mt-1 font-mono text-xs text-muted-foreground">
                                    /snippet/{snippet.slug}
                                </p>
                            </TableCell>
                            <TableCell className="align-top">
                                <Badge
                                    variant="outline"
                                    className="font-mono text-[10px] uppercase"
                                >
                                    {snippet.type}
                                </Badge>
                            </TableCell>
                            <TableCell className="align-top text-sm text-muted-foreground">
                                {dateFormat.format(new Date(snippet.datePosted))}
                            </TableCell>
                            <TableCell className="align-top text-sm text-muted-foreground">
                                {snippet.updatedAt
                                    ? dateFormat.format(
                                          new Date(snippet.updatedAt),
                                      )
                                    : "—"}
                            </TableCell>
                            <TableCell className="text-right align-top">
                                <div className="flex justify-end gap-1">
                                    <Button
                                        asChild
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                    >
                                        <Link
                                            href={`/snippet/${snippet.slug}`}
                                            target="_blank"
                                            aria-label={`View ${snippet.title}`}
                                        >
                                            <Eye className="h-4 w-4" />
                                        </Link>
                                    </Button>
                                    <Button
                                        asChild
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                    >
                                        <Link
                                            href={`${V1_SNIPPET_EDITOR_PATH}?id=${snippet.id}`}
                                            aria-label={`Edit ${snippet.title} in the classic editor`}
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </Link>
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-destructive hover:text-destructive"
                                        aria-label={`Delete ${snippet.title}`}
                                        onClick={() => onDelete(snippet)}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
