/** A potential issue with a post, shown in the editor and the post list. */
export interface PostDiagnostic {
    id: "missing-banner";
    label: string;
    detail: string;
}

const MISSING_BANNER: PostDiagnostic = {
    id: "missing-banner",
    label: "No banner",
    detail: "Post cards show an empty placeholder and link previews fall back to the default image.",
};

export function postDiagnostics(post: {
    bannerUrl?: string | null;
}): PostDiagnostic[] {
    const diagnostics: PostDiagnostic[] = [];
    if (!post.bannerUrl?.trim()) diagnostics.push(MISSING_BANNER);
    return diagnostics;
}
