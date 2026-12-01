"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { POSTS_LIST_PATH, V1_SNIPPET_EDITOR_PATH } from "./constants";

/** Shown in place of the editor when `mode=snippet`: snippets stay in v1. */
export function EditorSnippetNotice() {
    return (
        <div className="mx-auto max-w-xl px-4 py-16">
            <div className="space-y-4 text-center">
                <h1 className="text-2xl font-semibold">
                    Snippets live in the classic dashboard
                </h1>
                <p className="text-sm text-muted-foreground">
                    This editor is built for writing posts. Code snippets keep
                    their existing MDX format in the v1 dashboard.
                </p>
                <div className="flex justify-center gap-2">
                    <Button asChild size="sm">
                        <Link href={V1_SNIPPET_EDITOR_PATH}>
                            Open snippet editor
                            <ExternalLink className="ml-2 h-4 w-4" />
                        </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                        <Link href={POSTS_LIST_PATH}>Back to posts</Link>
                    </Button>
                </div>
            </div>
        </div>
    );
}

export default EditorSnippetNotice;
