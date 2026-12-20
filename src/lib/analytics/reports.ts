import type {
    EngagementReport,
    OverviewReport,
    PageLabel,
    PostDetailReport,
    PostsReport,
    RangeInfo,
    SourcesReport,
} from "./types";
import type { Prisma } from "@prisma/client";
import { publicPostPath } from "@/lib/diary";
import prisma from "@/utils/prisma";
import { analyticsDay, analyticsTimeZone } from "./config";
import {
    DayRange,
    Period,
    ResolvedPeriod,
    resolvePeriod,
} from "./period";
import {
    READ_MIN_ENGAGED_MS,
    READ_MIN_SCROLL,
    binTrend,
    buildSeries,
    fillBuckets,
    num,
    shapeTotals,
    unwrapId,
} from "./shape";

type Stage = Prisma.InputJsonObject;
type Row = Record<string, unknown>;
type Facets = Record<string, Row[]>;

const DELETED_POST_TITLE = "(deleted post)";
const TOP_LIMIT = 10;
const TREND_POINTS = 30;
const SCROLL_BOUNDS = [0, 25, 50, 75];
const SCROLL_LABELS = ["0-24%", "25-49%", "50-74%", "75-100%"];
const ENGAGED_BOUNDS = [0, 10_000, 30_000, 60_000, 180_000];
const ENGAGED_LABELS = ["< 10 s", "10-30 s", "30-60 s", "1-3 min", "3 min +"];

// Rows that sent an engagement beacon / that count as a read.
const MEASURED = {
    $cond: [{ $ne: [{ $type: "$engagedMs" }, "missing"] }, 1, 0],
};
const READ = {
    $cond: [
        {
            $and: [
                { $gte: ["$maxScroll", READ_MIN_SCROLL] },
                { $gte: ["$engagedMs", READ_MIN_ENGAGED_MS] },
            ],
        },
        1,
        0,
    ],
};

function dayOf(timeZone: string) {
    return {
        $dateToString: { format: "%Y-%m-%d", date: "$timestamp", timezone: timeZone },
    };
}

/** Runs one `$match` + `$facet` query over a day range, excluding bots. */
async function loadFacets(
    range: DayRange,
    facets: Record<string, Stage[]>,
    extraMatch: Stage = {},
): Promise<Facets> {
    const pipeline: Stage[] = [
        {
            $match: {
                timestamp: {
                    $gte: { $date: range.start.toISOString() },
                    $lt: { $date: range.end.toISOString() },
                },
                isBot: { $ne: true },
                ...extraMatch,
            },
        },
        { $facet: facets },
    ];
    const rows = (await prisma.pageView.aggregateRaw({ pipeline })) as unknown as Facets[];
    return rows[0] ?? {};
}

/** Distinct (visitor, day) pairs counted per `key`, e.g. per post or per day. */
function visitorsBy(timeZone: string, key: string | null, match: Stage = {}): Stage[] {
    const day = dayOf(timeZone);
    return [
        { $match: { visitorId: { $ne: null }, ...match } },
        {
            $group: {
                _id: key
                    ? { k: key, d: day, v: "$visitorId" }
                    : { k: "all", d: day, v: "$visitorId" },
            },
        },
        {
            $group: {
                _id: key ? "$_id.k" : "$_id.d",
                visitors: { $sum: 1 },
            },
        },
    ];
}

/** Scroll-depth and engaged-time histograms over rows that sent a beacon. */
function distributionFacets(): Record<string, Stage[]> {
    return {
        scroll: [
            { $match: { maxScroll: { $ne: null } } },
            {
                $bucket: {
                    groupBy: "$maxScroll",
                    boundaries: [...SCROLL_BOUNDS, 101],
                    default: "other",
                    output: { views: { $sum: 1 } },
                },
            },
        ],
        engaged: [
            { $match: { engagedMs: { $ne: null } } },
            {
                $bucket: {
                    groupBy: "$engagedMs",
                    boundaries: [...ENGAGED_BOUNDS, 3_600_001],
                    default: "other",
                    output: { views: { $sum: 1 } },
                },
            },
        ],
    };
}

function summaryFacets(timeZone: string): Record<string, Stage[]> {
    return {
        totals: [
            {
                $group: {
                    _id: null,
                    views: { $sum: 1 },
                    measured: { $sum: MEASURED },
                    engagedMs: { $sum: { $ifNull: ["$engagedMs", 0] } },
                    reads: { $sum: READ },
                },
            },
        ],
        daily: [{ $group: { _id: dayOf(timeZone), views: { $sum: 1 } } }],
        // Grouped per day, so "visitors" below sums to distinct (visitor, day) pairs.
        dailyVisitors: visitorsBy(timeZone, null),
    };
}

function summarise(range: DayRange, facets: Facets) {
    const series = buildSeries(range.days, facets.daily ?? [], facets.dailyVisitors ?? []);
    const visitors = series.reduce((sum, point) => sum + point.visitors, 0);
    return { totals: shapeTotals(facets.totals?.[0], visitors), series };
}

async function loadSummary(range: DayRange, timeZone: string) {
    return summarise(range, await loadFacets(range, summaryFacets(timeZone)));
}

interface PostMeta {
    title: string;
    link: string;
    publishedAt: Date | null;
    deleted: boolean;
    tags: string[];
}

async function loadPostMeta(ids: string[]): Promise<Map<string, PostMeta>> {
    if (ids.length === 0) return new Map();
    const posts = await prisma.posts.findMany({
        where: { id: { in: ids } },
        select: {
            id: true,
            title: true,
            link: true,
            publishedAt: true,
            deletedAt: true,
            tags: true,
        },
    });
    return new Map(
        posts.map((post) => [
            post.id,
            {
                title: post.title,
                link: post.link,
                publishedAt: post.publishedAt,
                deleted: post.deletedAt !== null,
                tags: post.tags,
            },
        ]),
    );
}

/**
 * Labels rows grouped by `postId ?? path` ({ postId?, path }) with the post
 * title, so a post reached by id, link or slug is one entry.
 */
async function labelPages(rows: Row[]): Promise<PageLabel[]> {
    const postIds = rows.flatMap((row) => unwrapId(row.postId) ?? []);
    const meta = await loadPostMeta(postIds);
    return rows.map((row) => {
        const postId = unwrapId(row.postId);
        if (!postId) {
            return { kind: "page" as const, postId: null, title: String(row.path), path: String(row.path), deleted: false };
        }
        const post = meta.get(postId);
        return {
            kind: "post" as const,
            postId,
            title: post?.title ?? DELETED_POST_TITLE,
            path: publicPostPath({ id: postId, link: post?.link, tags: post?.tags ?? [] }),
            deleted: !post || post.deleted,
        };
    });
}

const PAGE_KEY = { $ifNull: ["$postId", "$path"] };
const PAGE_FIELDS = { postId: { $first: "$postId" }, path: { $first: "$path" } };

/** Counts per `field` over entry views or all views, top N by count. */
function topBy(field: string, count: string, match: Stage = {}): Stage[] {
    return [
        { $match: { [field]: { $ne: null }, ...match } },
        { $group: { _id: `$${field}`, [count]: { $sum: 1 } } },
        { $sort: { [count]: -1, _id: 1 } },
        { $limit: TOP_LIMIT },
    ];
}

export async function resolveReportPeriod(period: Period): Promise<ResolvedPeriod> {
    const timeZone = analyticsTimeZone();
    let firstDay: string | undefined;
    if (period === "all") {
        const first = await prisma.pageView.findFirst({
            orderBy: { timestamp: "asc" },
            select: { timestamp: true },
        });
        firstDay = first ? analyticsDay(first.timestamp, timeZone) : undefined;
    }
    return resolvePeriod(period, { now: new Date(), timeZone, firstDay });
}

function rangeInfo(rp: ResolvedPeriod): RangeInfo {
    return {
        period: rp.period,
        timeZone: rp.timeZone,
        range: {
            start: rp.current.start.toISOString(),
            end: rp.current.end.toISOString(),
        },
    };
}

export async function overviewReport(rp: ResolvedPeriod): Promise<OverviewReport> {
    const [current, previous, pageFacets] = await Promise.all([
        loadSummary(rp.current, rp.timeZone),
        rp.previous ? loadSummary(rp.previous, rp.timeZone) : null,
        loadFacets(rp.current, {
            pages: [
                { $group: { _id: PAGE_KEY, ...PAGE_FIELDS, views: { $sum: 1 } } },
                { $sort: { views: -1, _id: 1 } },
                { $limit: TOP_LIMIT },
            ],
        }),
    ]);

    const pageRows = pageFacets.pages ?? [];
    const labels = await labelPages(pageRows);

    return {
        ...rangeInfo(rp),
        totals: current.totals,
        previous: previous?.totals ?? null,
        series: current.series,
        topPages: pageRows.map((row, index) => ({
            ...labels[index],
            views: num(row.views),
        })),
        // Computed per request from this environment's process.env.
        config: {
            secretMissing: !process.env.ANALYTICS_SECRET,
            siteUrlMissing: !process.env.SITE_URL,
        },
    };
}

export async function postsReport(rp: ResolvedPeriod): Promise<PostsReport> {
    const day = dayOf(rp.timeZone);
    const withPost = { postId: { $ne: null } };
    const facets = await loadFacets(rp.current, {
        stats: [
            { $match: withPost },
            {
                $group: {
                    _id: "$postId",
                    views: { $sum: 1 },
                    measured: { $sum: MEASURED },
                    engagedMs: { $sum: { $ifNull: ["$engagedMs", 0] } },
                    reads: { $sum: READ },
                },
            },
        ],
        visitors: visitorsBy(rp.timeZone, "$postId", withPost),
        daily: [
            { $match: withPost },
            { $group: { _id: { p: "$postId", d: day }, views: { $sum: 1 } } },
        ],
        pages: [
            { $match: { postId: null } },
            { $group: { _id: "$path", views: { $sum: 1 } } },
            { $sort: { views: -1, _id: 1 } },
            { $limit: 100 },
        ],
        pageVisitors: visitorsBy(rp.timeZone, "$path", { postId: null }),
    });

    const stats = facets.stats ?? [];
    const postIds = stats.flatMap((row) => unwrapId(row._id) ?? []);
    const [meta, lifetimeRows] = await Promise.all([
        loadPostMeta(postIds),
        postIds.length === 0
            ? []
            : (prisma.pageView.aggregateRaw({
                  pipeline: [
                      {
                          $match: {
                              postId: { $in: postIds.map((id) => ({ $oid: id })) },
                              isBot: { $ne: true },
                          },
                      },
                      { $group: { _id: "$postId", views: { $sum: 1 } } },
                  ],
              }) as unknown as Promise<Row[]>),
    ]);

    const visitorsById = new Map((facets.visitors ?? []).map((row) => [unwrapId(row._id), num(row.visitors)]));
    const lifetimeById = new Map(lifetimeRows.map((row) => [unwrapId(row._id), num(row.views)]));
    const dailyById = new Map<string | null, Map<string, number>>();
    for (const row of facets.daily ?? []) {
        const key = row._id as { p: unknown; d: string };
        const postId = unwrapId(key.p);
        const perDay = dailyById.get(postId) ?? new Map<string, number>();
        perDay.set(key.d, num(row.views));
        dailyById.set(postId, perDay);
    }

    const posts = stats
        .map((row) => {
            const postId = unwrapId(row._id);
            const post = postId ? meta.get(postId) : undefined;
            const perDay = dailyById.get(postId);
            const totals = shapeTotals(row, visitorsById.get(postId) ?? 0);
            return {
                postId,
                title: post?.title ?? DELETED_POST_TITLE,
                link: post?.link ?? null,
                publishedAt: post?.publishedAt?.toISOString() ?? null,
                deleted: !post || post.deleted,
                tags: post?.tags ?? [],
                ...totals,
                lifetimeViews: lifetimeById.get(postId) ?? totals.views,
                trend: binTrend(
                    rp.current.days.map((d) => perDay?.get(d) ?? 0),
                    TREND_POINTS,
                ),
            };
        })
        .sort((a, b) => b.views - a.views);

    const pageVisitors = new Map((facets.pageVisitors ?? []).map((row) => [String(row._id), num(row.visitors)]));
    const pages = (facets.pages ?? []).map((row) => ({
        path: String(row._id),
        views: num(row.views),
        visitors: pageVisitors.get(String(row._id)) ?? 0,
    }));

    // Performance by tag. Visitors are not summed: a reader of two posts would count twice.
    const tagTotals = new Map<string, { posts: number; views: number; measured: number; reads: number }>();
    for (const post of posts) {
        for (const tag of post.tags) {
            const entry = tagTotals.get(tag) ?? { posts: 0, views: 0, measured: 0, reads: 0 };
            entry.posts += 1;
            entry.views += post.views;
            entry.measured += post.measured;
            entry.reads += post.reads;
            tagTotals.set(tag, entry);
        }
    }
    const tags = [...tagTotals]
        .map(([tag, entry]) => ({
            tag,
            ...entry,
            readRate: entry.measured > 0 ? entry.reads / entry.measured : null,
        }))
        .sort((a, b) => b.views - a.views);

    return { ...rangeInfo(rp), posts, pages, tags };
}

export async function postDetailReport(
    rp: ResolvedPeriod,
    postId: string,
): Promise<PostDetailReport | null> {
    const postMatch = { postId: { $oid: postId } };
    const [facets, previous, lifetime, metaById] = await Promise.all([
        loadFacets(
            rp.current,
            {
                ...summaryFacets(rp.timeZone),
                channels: topBy("channel", "entries", { isEntry: true }),
                domains: topBy("referrerDomain", "entries", { isEntry: true }),
                countries: topBy("country", "views"),
                ...distributionFacets(),
            },
            postMatch,
        ),
        rp.previous
            ? loadFacets(rp.previous, summaryFacets(rp.timeZone), postMatch).then((f) =>
                  summarise(rp.previous as DayRange, f),
              )
            : null,
        prisma.pageView.aggregateRaw({
            pipeline: [
                { $match: { ...postMatch, isBot: { $ne: true } } },
                { $count: "views" },
            ],
        }) as unknown as Promise<Row[]>,
        loadPostMeta([postId]),
    ]);

    const lifetimeViews = num(lifetime[0]?.views);
    const post = metaById.get(postId);
    // Unknown post with no recorded views: nothing to report.
    if (!post && lifetimeViews === 0) return null;

    const current = summarise(rp.current, facets);
    return {
        ...rangeInfo(rp),
        post: {
            postId,
            title: post?.title ?? DELETED_POST_TITLE,
            link: post?.link ?? null,
            publishedAt: post?.publishedAt?.toISOString() ?? null,
            deleted: !post || post.deleted,
            tags: post?.tags ?? [],
        },
        lifetimeViews,
        totals: current.totals,
        previous: previous?.totals ?? null,
        series: current.series,
        channels: (facets.channels ?? []).map((row) => ({ channel: String(row._id), entries: num(row.entries) })),
        domains: (facets.domains ?? []).map((row) => ({ domain: String(row._id), entries: num(row.entries) })),
        countries: (facets.countries ?? []).map((row) => ({ country: String(row._id), views: num(row.views) })),
        scroll: fillBuckets(facets.scroll ?? [], SCROLL_BOUNDS, SCROLL_LABELS),
        engagedTime: fillBuckets(facets.engaged ?? [], ENGAGED_BOUNDS, ENGAGED_LABELS),
    };
}

/** Entry views only: old rows (no `isEntry`) carry unreliable referrers. */
export async function sourcesReport(rp: ResolvedPeriod): Promise<SourcesReport> {
    const entry = { isEntry: true };
    const facets = await loadFacets(rp.current, {
        channels: [
            { $match: { ...entry, channel: { $ne: null } } },
            { $group: { _id: "$channel", entries: { $sum: 1 } } },
            { $sort: { entries: -1, _id: 1 } },
        ],
        domains: topBy("referrerDomain", "entries", entry),
        campaigns: [
            { $match: { ...entry, utmCampaign: { $ne: null } } },
            {
                $group: {
                    _id: { c: "$utmCampaign", s: "$utmSource", m: "$utmMedium" },
                    entries: { $sum: 1 },
                },
            },
            { $sort: { entries: -1 } },
            { $limit: TOP_LIMIT },
        ],
        entryPages: [
            { $match: entry },
            { $group: { _id: PAGE_KEY, ...PAGE_FIELDS, entries: { $sum: 1 } } },
            { $sort: { entries: -1, _id: 1 } },
            { $limit: TOP_LIMIT },
        ],
        // All views, not only entries; rows without a country header are left out.
        countries: topBy("country", "views"),
        devices: topBy("deviceType", "views"),
        browsers: topBy("browser", "views"),
        operatingSystems: topBy("os", "views"),
    });

    const entryPageRows = facets.entryPages ?? [];
    const labels = await labelPages(entryPageRows);
    const channels = (facets.channels ?? []).map((row) => ({ channel: String(row._id), entries: num(row.entries) }));

    return {
        ...rangeInfo(rp),
        entries: channels.reduce((sum, row) => sum + row.entries, 0),
        channels,
        domains: (facets.domains ?? []).map((row) => ({ domain: String(row._id), entries: num(row.entries) })),
        campaigns: (facets.campaigns ?? []).map((row) => {
            const key = row._id as { c: string; s: string | null; m: string | null };
            return { campaign: key.c, source: key.s, medium: key.m, entries: num(row.entries) };
        }),
        entryPages: entryPageRows.map((row, index) => ({ ...labels[index], entries: num(row.entries) })),
        countries: (facets.countries ?? []).map((row) => ({ country: String(row._id), views: num(row.views) })),
        devices: (facets.devices ?? []).map((row) => ({ device: String(row._id), views: num(row.views) })),
        browsers: (facets.browsers ?? []).map((row) => ({ browser: String(row._id), views: num(row.views) })),
        operatingSystems: (facets.operatingSystems ?? []).map((row) => ({ os: String(row._id), views: num(row.views) })),
    };
}

/** Engagement across post views (pages without a post are not "read"). */
export async function engagementReport(rp: ResolvedPeriod): Promise<EngagementReport> {
    const facets = await loadFacets(
        rp.current,
        {
            totals: summaryFacets(rp.timeZone).totals,
            ...distributionFacets(),
        },
        { postId: { $ne: null } },
    );

    const totals = shapeTotals(facets.totals?.[0], 0);
    return {
        ...rangeInfo(rp),
        views: totals.views,
        measured: totals.measured,
        // Views with no beacon (e.g. killed mobile tabs) are unknown, not bounces.
        unknown: totals.views - totals.measured,
        reads: totals.reads,
        readRate: totals.readRate,
        avgEngagedMs: totals.avgEngagedMs,
        thresholds: { minScroll: READ_MIN_SCROLL, minEngagedMs: READ_MIN_ENGAGED_MS },
        scroll: fillBuckets(facets.scroll ?? [], SCROLL_BOUNDS, SCROLL_LABELS),
        engagedTime: fillBuckets(facets.engaged ?? [], ENGAGED_BOUNDS, ENGAGED_LABELS),
    };
}
