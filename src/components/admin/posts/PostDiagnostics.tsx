import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { postDiagnostics } from "@/lib/postDiagnostics";
import type { Post } from "./types";

/** Warning badges for a post's potential issues; nothing when there are none. */
export default function PostDiagnostics({ post }: { post: Post }) {
    const diagnostics = postDiagnostics(post);
    if (diagnostics.length === 0) return null;

    return (
        <>
            {diagnostics.map((diagnostic) => (
                <Badge
                    key={diagnostic.id}
                    variant="outline"
                    title={diagnostic.detail}
                    className="gap-1 border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                >
                    <AlertTriangle className="h-3 w-3" aria-hidden />
                    {diagnostic.label}
                </Badge>
            ))}
        </>
    );
}
