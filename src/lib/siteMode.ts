export const SITE_MODE_COOKIE = "site-mode";

export const SITE_MODES = ["simple", "personality"] as const;
export type SiteMode = (typeof SITE_MODES)[number];

/** What crawlers, and visitors who have not chosen yet, are served. Lightest page weight. */
export const DEFAULT_SITE_MODE: SiteMode = "simple";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Unknown or missing values fall back to the default instead of failing. */
export function parseSiteMode(value: string | null | undefined): SiteMode {
    return SITE_MODES.find((mode) => mode === value) ?? DEFAULT_SITE_MODE;
}

/** The `document.cookie` assignment that remembers a visitor's choice. */
export function siteModeCookie(mode: SiteMode): string {
    return `${SITE_MODE_COOKIE}=${mode}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
}
