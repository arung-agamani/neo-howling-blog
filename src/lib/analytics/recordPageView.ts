import { after, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import prisma from "@/utils/prisma";
import { parseUserAgent } from "@/utils/user-agent-parser";
import { analyticsDay, warnOnce } from "./config";
import { normalizePath } from "./payload";
import { classifySource } from "./source";
import { visitorHash } from "./visitor";

const MAX_USER_AGENT_LENGTH = 256;

export interface PageViewInput {
    path: string;
    viewId?: string;
    postId?: string;
    isEntry?: boolean;
    referrer?: string;
    utm?: { source?: string; medium?: string; campaign?: string };
}

/**
 * Validates nothing (callers have already parsed the body and checked the
 * origin) and schedules the write with `after()`, so serverless platforms
 * keep the function alive until the row is stored.
 *
 * Skipped: signed-in admin/editor sessions. If the session check itself
 * fails the view is still recorded, because dropping it would silently stop
 * all tracking whenever auth is misconfigured.
 */
export async function recordPageView(
    req: NextRequest,
    input: PageViewInput,
    ownHosts: Set<string>,
) {
    try {
        const token = await getToken({
            req,
            secret: process.env.NEXTAUTH_SECRET,
        });
        if (token?.role === "admin" || token?.role === "editor") return;
    } catch (error) {
        console.error("[Analytics] Owner check failed; recording view:", error);
    }

    const userAgent = req.headers.get("user-agent") ?? "";
    const parsedUserAgent = parseUserAgent(userAgent);
    const ip =
        req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
        req.headers.get("x-real-ip") ||
        "";

    const secret = process.env.ANALYTICS_SECRET;
    if (!secret) {
        warnOnce(
            "secret",
            "ANALYTICS_SECRET is not set: views are recorded without a visitor id.",
        );
    }
    if (!process.env.SITE_URL) {
        warnOnce(
            "site-url",
            "SITE_URL is not set: own-site referrers are recognised by the request host only.",
        );
    }

    const source = input.isEntry
        ? classifySource({
              referrer: input.referrer,
              utmMedium: input.utm?.medium,
              ownHosts,
          })
        : null;
    const utm = input.isEntry ? input.utm : undefined;
    const countryHeader = req.headers.get("x-vercel-ip-country");

    const data = {
        path: normalizePath(input.path),
        userAgent: userAgent.slice(0, MAX_USER_AGENT_LENGTH) || null,
        deviceType: parsedUserAgent.deviceType,
        browser: parsedUserAgent.browser,
        os: parsedUserAgent.os,
        isBot: parsedUserAgent.deviceType === "bot",
        visitorId: visitorHash({
            ip,
            userAgent,
            day: analyticsDay(new Date()),
            secret,
        }),
        viewId: input.viewId,
        postId: input.postId,
        isEntry: input.isEntry,
        referrer: source?.referrer,
        referrerDomain: source?.referrerDomain,
        channel: source?.channel,
        utmSource: utm?.source,
        utmMedium: utm?.medium,
        utmCampaign: utm?.campaign,
        country:
            countryHeader && /^[A-Z]{2}$/.test(countryHeader)
                ? countryHeader
                : null,
    };

    after(async () => {
        try {
            await prisma.pageView.create({ data });
        } catch (error) {
            console.error("[Analytics] Failed to store page view:", error);
        }
    });
}
