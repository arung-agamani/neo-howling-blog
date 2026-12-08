import React, { PropsWithChildren } from "react";
import { Metadata } from "next";
import { PageViewTracker } from "@/hooks/usePageView";
import PersonalityShell from "@/components/site/PersonalityShell";
import SimpleShell from "@/components/site/SimpleShell";
import SiteModeChooser from "@/components/site/SiteModeChooser";
import { getSiteChoice } from "@/lib/siteMode.server";

import "./globals.css";
import "./user-style.css";
import { Provider } from "./ThemeProvider";

export const metadata: Metadata = {
    title: "Howling Blog",
    icons: {
        icon: "/favicon.png",
    },
};

const V2Layout: React.FC<PropsWithChildren> = async ({ children }) => {
    const { mode, chosen } = await getSiteChoice();

    return (
        <html suppressHydrationWarning data-site-mode={mode}>
            <head>
                {mode === "personality" && (
                    <>
                        <link
                            rel="preconnect"
                            href="https://fonts.googleapis.com"
                        />
                        <link
                            rel="preconnect"
                            href="https://fonts.gstatic.com"
                            crossOrigin="anonymous"
                        />
                        <link
                            href="https://fonts.googleapis.com/css2?family=Klee+One&display=swap"
                            rel="stylesheet"
                        />
                    </>
                )}
            </head>
            <body>
                <Provider>
                    <PageViewTracker />
                    {!chosen && <SiteModeChooser />}
                    {mode === "simple" ? (
                        <SimpleShell>{children}</SimpleShell>
                    ) : (
                        <PersonalityShell>{children}</PersonalityShell>
                    )}
                </Provider>
            </body>
        </html>
    );
};

export default V2Layout;
