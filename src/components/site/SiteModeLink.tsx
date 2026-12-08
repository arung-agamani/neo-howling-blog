"use client";

import type { SiteMode } from "@/lib/siteMode";
import { useSiteModeSetter } from "./useSiteModeSetter";

/** A text button that switches the whole site to `mode`. */
export default function SiteModeLink({
    mode,
    children,
    className,
}: {
    mode: SiteMode;
    children: React.ReactNode;
    className?: string;
}) {
    const setMode = useSiteModeSetter();

    return (
        <button
            type="button"
            className={className}
            onClick={() => setMode(mode)}
        >
            {children}
        </button>
    );
}
