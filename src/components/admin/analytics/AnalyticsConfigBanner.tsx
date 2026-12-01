import React from "react";
import { TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { OverviewReport } from "@/lib/analytics/types";

/**
 * Warnings about the environment serving this page. A local admin pointed at
 * production reports the local environment, not production's.
 */
export default function AnalyticsConfigBanner({
    config,
}: {
    config?: OverviewReport["config"];
}) {
    if (!config || (!config.secretMissing && !config.siteUrlMissing)) return null;

    return (
        <Alert>
            <TriangleAlert className="h-4 w-4" />
            <AlertTitle>Analytics configuration</AlertTitle>
            <AlertDescription className="space-y-1">
                {config.secretMissing && (
                    <p>
                        Daily visitors are unavailable in this environment because{" "}
                        <code>ANALYTICS_SECRET</code> is not set.
                    </p>
                )}
                {config.siteUrlMissing && (
                    <p>
                        <code>SITE_URL</code> is not set, so visits from your own
                        site are recognised by the request host only.
                    </p>
                )}
            </AlertDescription>
        </Alert>
    );
}
