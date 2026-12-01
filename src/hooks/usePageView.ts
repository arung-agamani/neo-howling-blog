"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { beginView, endView } from "@/lib/analytics/client";

// Post pages report their own views (with the post id), so the layout-level
// tracker leaves them alone. A path that matches but renders a 404 therefore
// records nothing, which is intended.
const POST_PAGE_PATH = /^\/post\/[^/]+\/?$/;

/**
 * Layout-level tracker: records a view whenever the pathname changes, except
 * on post pages. Mount once per layout.
 */
export function PageViewTracker(): null {
    const pathname = usePathname();

    useEffect(() => {
        if (!POST_PAGE_PATH.test(pathname)) beginView(pathname);
    }, [pathname]);

    return null;
}

/**
 * Rendered by the post page once the post exists. Records the view with the
 * canonical post id and ends it (sending engagement) when the reader leaves.
 */
export function PostViewTracker({ postId }: { postId: string }): null {
    const pathname = usePathname();

    useEffect(() => {
        beginView(pathname, postId);
        return endView;
    }, [pathname, postId]);

    return null;
}
