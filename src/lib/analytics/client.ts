/**
 * Browser-side page view tracker. Client only: nothing here may be imported by
 * server code, and every function is meant to run from an effect.
 *
 * One view is active at a time. `beginView` ends the previous view (sending
 * its engagement) and starts a new one; `endView` ends the active view. The
 * first view of a document load is the entry view and is the only one that
 * carries the referrer and UTM parameters, because `document.referrer` does
 * not change on client-side navigations.
 *
 * Engagement = time the tab was visible plus the deepest scroll reached. It is
 * sent as cumulative values whenever the page is hidden or the view ends; the
 * server keeps the last beacon. Scroll depth is sampled on scroll events, when
 * the tab is hidden, and once shortly after the view starts (so a post that
 * fits on screen counts as fully scrolled). It is deliberately NOT sampled when
 * a view ends: by then the DOM already belongs to the next page.
 */

const TRACK_URL = "/api/v2/analytics/track";
const ENGAGEMENT_URL = "/api/v2/analytics/engagement";
// Written by the old tracker; no longer used, removed from visitors' browsers.
const LEGACY_VISITOR_KEY = "howling_visitor_id";
const INITIAL_SCROLL_SAMPLE_MS = 1500;
const MAX_REFERRER_LENGTH = 512;
const MAX_UTM_LENGTH = 128;

interface ActiveView {
    viewId: string;
    path: string;
    postId?: string;
    /** Visible time accumulated so far, excluding the running interval. */
    visibleMs: number;
    /** Start of the running visible interval; null while the tab is hidden. */
    visibleSince: number | null;
    maxScroll: number;
    lastSent: string | null;
}

let active: ActiveView | null = null;
let entryRecorded = false;
let initialised = false;

/** Development hosts are never tracked. */
export function isDevHost(hostname: string, port: string): boolean {
    return (
        hostname === "localhost" ||
        hostname === "127.0.0.1" ||
        hostname.startsWith("192.168.") ||
        hostname.startsWith("10.") ||
        hostname.endsWith(".local") ||
        hostname.includes("dev.") ||
        port !== ""
    );
}

function post(url: string, payload: object) {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon?.(url, body)) return;

    // No Beacon API, or its queue is full: keepalive lets the request outlive the page.
    fetch(url, {
        method: "POST",
        body,
        headers: { "Content-Type": "application/json" },
        keepalive: true,
    }).catch(() => {
        // Analytics must never affect the page.
    });
}

function sampleScroll() {
    if (!active) return;

    const { scrollHeight } = document.documentElement;
    const reached =
        scrollHeight <= window.innerHeight
            ? 100
            : Math.round(
                  ((window.scrollY + window.innerHeight) / scrollHeight) * 100,
              );
    active.maxScroll = Math.max(active.maxScroll, Math.min(100, reached));
}

function stopClock(view: ActiveView) {
    if (view.visibleSince === null) return;
    view.visibleMs += Date.now() - view.visibleSince;
    view.visibleSince = null;
}

function sendEngagement(view: ActiveView) {
    const engagedMs = Math.round(view.visibleMs);
    const { maxScroll } = view;
    // Nothing measured, or nothing new since the last beacon.
    if (engagedMs === 0 && maxScroll === 0) return;
    const signature = `${engagedMs}:${maxScroll}`;
    if (signature === view.lastSent) return;

    view.lastSent = signature;
    post(ENGAGEMENT_URL, { viewId: view.viewId, engagedMs, maxScroll });
}

function onHidden() {
    if (!active) return;
    stopClock(active);
    sampleScroll();
    sendEngagement(active);
}

function onVisibilityChange() {
    if (document.visibilityState === "hidden") {
        onHidden();
    } else if (active && active.visibleSince === null) {
        active.visibleSince = Date.now();
    }
}

function readUtm() {
    const params = new URLSearchParams(window.location.search);
    const read = (name: string) =>
        params.get(name)?.slice(0, MAX_UTM_LENGTH) || undefined;
    const utm = {
        source: read("utm_source"),
        medium: read("utm_medium"),
        campaign: read("utm_campaign"),
    };
    return utm.source || utm.medium || utm.campaign ? utm : undefined;
}

function initialise() {
    if (initialised) return;
    initialised = true;

    try {
        localStorage.removeItem(LEGACY_VISITOR_KEY);
    } catch {
        // Storage may be blocked; nothing to clean up then.
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", onHidden);
    window.addEventListener("scroll", sampleScroll, { passive: true });
}

/** Ends the active view and sends its final engagement. */
export function endView() {
    if (!active) return;
    stopClock(active);
    sendEngagement(active);
    active = null;
}

/**
 * Starts tracking a page view, ending the previous one. Calling it again for
 * the view that is already active is a no-op.
 */
export function beginView(path: string, postId?: string) {
    if (isDevHost(window.location.hostname, window.location.port)) return;
    if (active?.path === path && active.postId === postId) return;

    endView();
    initialise();

    const isEntry = !entryRecorded;
    entryRecorded = true;

    const view: ActiveView = {
        viewId:
            crypto.randomUUID?.() ??
            `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`,
        path,
        postId,
        visibleMs: 0,
        visibleSince:
            document.visibilityState === "visible" ? Date.now() : null,
        maxScroll: 0,
        lastSent: null,
    };
    active = view;

    post(TRACK_URL, {
        viewId: view.viewId,
        path,
        postId,
        isEntry,
        referrer: isEntry
            ? document.referrer.slice(0, MAX_REFERRER_LENGTH) || undefined
            : undefined,
        utm: isEntry ? readUtm() : undefined,
    });

    setTimeout(() => {
        if (active === view) sampleScroll();
    }, INITIAL_SCROLL_SAMPLE_MS);
}
