"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Client-only media query hook. The server snapshot is `false` so markup is
 * stable during hydration; `matchMedia` updates after mount.
 */
export function useMediaQuery(query: string): boolean {
    const subscribe = useCallback(
        (callback: () => void) => {
            const media = window.matchMedia(query);
            media.addEventListener("change", callback);
            return () => media.removeEventListener("change", callback);
        },
        [query],
    );

    const getSnapshot = useCallback(() => {
        return window.matchMedia(query).matches;
    }, [query]);

    return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
