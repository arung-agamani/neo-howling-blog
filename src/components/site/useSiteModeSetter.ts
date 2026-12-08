"use client";

import { useRouter } from "next/navigation";
import { siteModeCookie, type SiteMode } from "@/lib/siteMode";

/** Remembers the visitor's layout in a cookie and re-renders the page. */
export function useSiteModeSetter() {
    const router = useRouter();

    return (mode: SiteMode) => {
        document.cookie = siteModeCookie(mode);
        router.refresh();
    };
}
