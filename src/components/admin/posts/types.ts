import type { PostSort } from "@/lib/postListSort";

export interface Post {
    id: string;
    title: string;
    link: string;
    author?: string;
    createdAt: string;
    publishedAt: string | null;
    updatedAt: string;
    description?: string;
    tags: string[];
    bannerUrl?: string;
    isPublished: boolean;
    deletedAt: string | null;
}

export type FilterStatus = "all" | "published" | "draft" | "trash";

export const POST_VIEW_MODES = ["cards", "table"] as const;
export type PostViewMode = (typeof POST_VIEW_MODES)[number];

export type BulkPostAction =
    | "publish"
    | "unpublish"
    | "trash"
    | "restore"
    | "purge";

export interface PostsCounts {
    all: number;
    published: number;
    draft: number;
    trash: number;
}

export interface PostsStatsProps {
    counts: PostsCounts;
    isLoading?: boolean;
}

export interface PostActionHandlers {
    onTogglePublish: (post: Post) => void;
    onRequestTrash: (post: Post) => void;
    onRestore: (post: Post) => void;
    onRequestPurge: (post: Post) => void;
}

export interface PostsTableProps extends PostActionHandlers {
    posts: Post[];
    filterStatus: FilterStatus;
    searchTerm?: string;
    /** Background refetch in progress; the current results stay visible. */
    isFetching?: boolean;
    busyPostId?: string | null;
    viewMode: PostViewMode;
    onViewModeChange: (mode: PostViewMode) => void;
    sort: PostSort;
    onSortChange: (sort: PostSort) => void;
    selectedIds: ReadonlySet<string>;
    onSelectChange: (post: Post, selected: boolean) => void;
    onSelectAllChange: (selected: boolean) => void;
    bulkBusy: boolean;
    onBulkAction: (action: BulkPostAction) => void;
}

export interface PostCardProps extends PostActionHandlers {
    post: Post;
    busy?: boolean;
    selected: boolean;
    onSelectChange: (post: Post, selected: boolean) => void;
}

export interface PostsFiltersProps {
    searchTerm: string;
    filterStatus: FilterStatus;
    selectedTags: string[];
    onSearchChange: (term: string) => void;
    onFilterChange: (status: FilterStatus) => void;
    onTagsChange: (tags: string[]) => void;
}
