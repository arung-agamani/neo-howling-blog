export interface Post {
    title: string;
    id: string;
    author: string | null;
    link: string;
    bannerUrl: string | null;
    publishedAt: Date | null;
    description: string;
    isPublished: boolean;
    tags: string[];
    updatedAt: Date;
    deletedAt: Date | null;
}

export interface RecommendedPost {
    id: string;
    title: string;
    description: string;
    bannerUrl: string | null;
    publishedAt: Date | null;
    link: string;
    tags: string[];
}

export interface PaginationMetadata {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export interface ApiV1Response<T = unknown> {
    success: boolean;
    errors: string[];
    data: T;
}

export interface ApiV1PaginatedResponse<T = unknown> extends ApiV1Response<T> {
    pagination: PaginationMetadata;
}
