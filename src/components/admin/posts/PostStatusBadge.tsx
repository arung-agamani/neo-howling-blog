import { Badge } from "@/components/ui/badge";
import type { Post } from "./types";

export default function PostStatusBadge({ post }: { post: Post }) {
    if (post.deletedAt) return <Badge variant="outline">Trashed</Badge>;
    return post.isPublished ? (
        <Badge>Published</Badge>
    ) : (
        <Badge variant="secondary">Draft</Badge>
    );
}
