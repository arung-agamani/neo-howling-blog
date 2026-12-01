/** Snippets keep their MDX editor in the v1 dashboard. */
export const V1_SNIPPET_EDITOR_PATH = "/dashboard/main/snippets/edit";

export const POSTS_LIST_PATH = "/admin/main/posts";

export const editorPathForPost = (id: string) =>
    `/admin/main/editor?mode=post&id=${id}`;
