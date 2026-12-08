import { cookies } from "next/headers";
import {
    parseSiteMode,
    SITE_MODE_COOKIE,
    SITE_MODES,
    type SiteMode,
} from "./siteMode";

/**
 * The visitor's layout and whether they picked it. Reading the cookie makes
 * the calling route render per request.
 */
export async function getSiteChoice(): Promise<{
    mode: SiteMode;
    chosen: boolean;
}> {
    const store = await cookies();
    const raw = store.get(SITE_MODE_COOKIE)?.value;
    return {
        mode: parseSiteMode(raw),
        chosen: SITE_MODES.some((mode) => mode === raw),
    };
}

export async function getSiteMode(): Promise<SiteMode> {
    return (await getSiteChoice()).mode;
}
