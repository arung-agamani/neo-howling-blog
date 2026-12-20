import type { Period } from "./period";
import type { SeriesPoint, Totals } from "./shape";

// Response bodies of GET /api/v2/analytics/*. The server builders in
// reports.ts are annotated with these, and the admin UI imports them
// (type-only: nothing server-side is bundled).

export interface RangeInfo {
    period: Period;
    timeZone: string;
    /** First instant of the period and the instant after its last day (ISO). */
    range: { start: string; end: string };
}

/** A page, with posts reached by id, link or slug merged into one entry. */
export interface PageLabel {
    kind: "post" | "page";
    postId: string | null;
    title: string;
    path: string;
    deleted: boolean;
}

export interface TopPage extends PageLabel {
    views: number;
}

export interface OverviewReport extends RangeInfo {
    totals: Totals;
    /** Equal previous period; null for "all". */
    previous: Totals | null;
    /** One point per day of the period, zero-filled. */
    series: SeriesPoint[];
    topPages: TopPage[];
    /** Warnings about this environment's configuration. */
    config: { secretMissing: boolean; siteUrlMissing: boolean };
}

export interface PostRow extends Totals {
    postId: string | null;
    title: string;
    link: string | null;
    publishedAt: string | null;
    deleted: boolean;
    tags: string[];
    /** Views since the post went up, not only in the period. */
    lifetimeViews: number;
    /** Daily views over the period, at most 30 points. */
    trend: number[];
}

export interface PageRow {
    path: string;
    views: number;
    visitors: number;
}

export interface TagRow {
    tag: string;
    posts: number;
    views: number;
    measured: number;
    reads: number;
    readRate: number | null;
}

export interface PostsReport extends RangeInfo {
    posts: PostRow[];
    /** Paths that are not posts. */
    pages: PageRow[];
    tags: TagRow[];
}

export interface Bucket {
    bucket: string;
    views: number;
}

export interface ChannelRow {
    channel: string;
    entries: number;
}

export interface DomainRow {
    domain: string;
    entries: number;
}

export interface CountryRow {
    country: string;
    views: number;
}

export interface PostDetailReport extends RangeInfo {
    post: {
        postId: string;
        title: string;
        link: string | null;
        publishedAt: string | null;
        deleted: boolean;
        tags: string[];
    };
    lifetimeViews: number;
    totals: Totals;
    previous: Totals | null;
    series: SeriesPoint[];
    channels: ChannelRow[];
    domains: DomainRow[];
    countries: CountryRow[];
    scroll: Bucket[];
    engagedTime: Bucket[];
}

export interface SourcesReport extends RangeInfo {
    /** Entry views: the initial page load of a visit. */
    entries: number;
    channels: ChannelRow[];
    domains: DomainRow[];
    campaigns: {
        campaign: string;
        source: string | null;
        medium: string | null;
        entries: number;
    }[];
    entryPages: (PageLabel & { entries: number })[];
    /** The rows below count all views, not only entries. */
    countries: CountryRow[];
    devices: { device: string; views: number }[];
    browsers: { browser: string; views: number }[];
    operatingSystems: { os: string; views: number }[];
}

export interface EngagementReport extends RangeInfo {
    views: number;
    /** Views that sent an engagement beacon. */
    measured: number;
    /** Views without a beacon: unknown, not bounces. */
    unknown: number;
    reads: number;
    readRate: number | null;
    avgEngagedMs: number | null;
    thresholds: { minScroll: number; minEngagedMs: number };
    scroll: Bucket[];
    engagedTime: Bucket[];
}
