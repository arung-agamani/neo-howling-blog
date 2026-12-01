/** Lower-cased host name without port or a leading "www.", or null if unparseable. */
function hostKey(urlLike: string): string | null {
    try {
        return new URL(urlLike).hostname.toLowerCase().replace(/^www\./, "");
    } catch {
        return null;
    }
}

/**
 * Hosts that count as this site: the host the request was sent to, plus the
 * host of SITE_URL when configured. Used for the same-origin check and to
 * treat own-site referrers as direct traffic.
 */
export function ownHostsFor(
    requestHost: string | null,
    siteUrl: string | undefined,
): Set<string> {
    const hosts = new Set<string>();
    for (const candidate of [
        requestHost ? `http://${requestHost}` : null,
        siteUrl,
    ]) {
        const key = candidate ? hostKey(candidate) : null;
        if (key) hosts.add(key);
    }
    return hosts;
}

/**
 * True when a browser request originates from this site. Browsers set
 * Sec-Fetch-Site themselves; Origin is the fallback for older ones. A request
 * with neither header is rejected. Scripts that forge headers can still pass,
 * so this stops casual cross-site spoofing only.
 */
export function isSameOrigin(headers: Headers, ownHosts: Set<string>): boolean {
    const fetchSite = headers.get("sec-fetch-site");
    if (fetchSite) return fetchSite === "same-origin";

    const origin = headers.get("origin");
    const originHost = origin ? hostKey(origin) : null;
    return originHost !== null && ownHosts.has(originHost);
}
