export type Channel =
    | "direct"
    | "search"
    | "social"
    | "email"
    | "paid"
    | "external";

export interface SourceInfo {
    /** Origin + path of an external referrer; query and hash are dropped. */
    referrer: string | null;
    /** Host without "www."; null when there is no external referrer. */
    referrerDomain: string | null;
    channel: Channel;
}

const MAX_REFERRER_LENGTH = 512;

// Matched as a dot-separated label among the last three labels of the host,
// so google.com, www.google.co.jp and news.google.com match but
// google.evil.example.com does not.
const SEARCH_LABELS = [
    "google",
    "bing",
    "duckduckgo",
    "yahoo",
    "baidu",
    "yandex",
    "ecosia",
    "kagi",
];

// Matched as the host itself or any subdomain of it.
const SOCIAL_DOMAINS = [
    "x.com",
    "twitter.com",
    "t.co",
    "facebook.com",
    "instagram.com",
    "threads.net",
    "reddit.com",
    "linkedin.com",
    "lnkd.in",
    "youtube.com",
    "youtu.be",
    "bsky.app",
    "mastodon.social",
    "discord.com",
    "t.me",
    "telegram.org",
];

// utm_medium values that decide the channel on their own. An unrecognised
// medium falls through to referrer classification.
const MEDIUM_CHANNELS: [RegExp, Channel][] = [
    [/social/, "social"],
    [/mail|newsletter/, "email"],
    [/cpc|ppc|paid|display|banner/, "paid"],
    [/^(organic|search)$/, "search"],
];

function isSearchHost(host: string) {
    const labels = host.split(".");
    return SEARCH_LABELS.some((name) => {
        const index = labels.indexOf(name);
        return index >= 0 && index >= labels.length - 3;
    });
}

function isSocialHost(host: string) {
    return SOCIAL_DOMAINS.some(
        (domain) => host === domain || host.endsWith(`.${domain}`),
    );
}

/**
 * Derives the traffic source of an entry view.
 *
 * Order: a recognised utm_medium wins; no referrer or a referrer on one of
 * `ownHosts` is direct; then search list, social list, otherwise external.
 */
export function classifySource({
    referrer,
    utmMedium,
    ownHosts,
}: {
    referrer: string | undefined;
    utmMedium: string | undefined;
    ownHosts: Set<string>;
}): SourceInfo {
    let url: URL | null = null;
    if (referrer) {
        try {
            const parsed = new URL(referrer);
            if (parsed.protocol === "http:" || parsed.protocol === "https:") {
                url = parsed;
            }
        } catch {
            // An unparseable referrer is treated as no referrer.
        }
    }

    const host = url?.hostname.toLowerCase().replace(/^www\./, "") ?? null;
    const isExternal = url !== null && host !== null && !ownHosts.has(host);
    const source: SourceInfo =
        isExternal && url
            ? {
                  referrer: `${url.origin}${url.pathname}`.slice(
                      0,
                      MAX_REFERRER_LENGTH,
                  ),
                  referrerDomain: host,
                  channel: "external",
              }
            : { referrer: null, referrerDomain: null, channel: "direct" };

    const medium = utmMedium?.trim().toLowerCase();
    const fromMedium = medium
        ? MEDIUM_CHANNELS.find(([pattern]) => pattern.test(medium))
        : undefined;
    if (fromMedium) return { ...source, channel: fromMedium[1] };

    if (host && isExternal) {
        if (isSearchHost(host)) return { ...source, channel: "search" };
        if (isSocialHost(host)) return { ...source, channel: "social" };
    }
    return source;
}
