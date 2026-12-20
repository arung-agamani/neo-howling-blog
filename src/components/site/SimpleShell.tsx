import React, { PropsWithChildren } from "react";
import Link from "next/link";
import { Inter, JetBrains_Mono, Source_Serif_4 } from "next/font/google";
import SiteModeLink from "./SiteModeLink";
import SimpleThemeToggle from "./SimpleThemeToggle";
import { SITE_NAME, SITE_REPO_URL } from "./siteInfo";
import "./simple.css";

const sans = Inter({ subsets: ["latin"], display: "swap", variable: "--font-sans" });
const serif = Source_Serif_4({
    subsets: ["latin"],
    display: "swap",
    variable: "--font-serif",
});
const mono = JetBrains_Mono({
    subsets: ["latin"],
    display: "swap",
    variable: "--font-mono",
});

const NAV_LINK = "simple-mono text-sm text-muted-foreground transition-colors hover:text-foreground";
const CONTAINER = "mx-auto w-full max-w-5xl px-4 sm:px-6";

/** The plain reading layout: a standard blog frame with system-neutral colours. */
export default function SimpleShell({ children }: PropsWithChildren) {
    return (
        <div
            className={`${sans.variable} ${serif.variable} ${mono.variable} simple-root flex min-h-screen flex-col bg-background text-foreground antialiased`}
        >
            <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
                <div
                    className={`${CONTAINER} flex h-14 items-center justify-between`}
                >
                    <Link href="/" className="font-bold tracking-tight">
                        {SITE_NAME}
                    </Link>
                    <nav className="flex items-center gap-5">
                        <Link href="/" className={NAV_LINK}>
                            Home
                        </Link>
                        <Link href="/diary" className={NAV_LINK}>
                            Diary
                        </Link>
                        <Link href="/gallery" className={NAV_LINK}>
                            Gallery
                        </Link>
                        <a
                            href={SITE_REPO_URL}
                            target="_blank"
                            rel="noreferrer"
                            className={NAV_LINK}
                        >
                            GitHub
                        </a>
                        <SimpleThemeToggle />
                    </nav>
                </div>
            </header>

            <main className={`${CONTAINER} flex-1 py-10`}>{children}</main>

            <footer className="border-t">
                <div
                    className={`${CONTAINER} flex flex-col gap-2 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between`}
                >
                    <p className="simple-mono">© {new Date().getFullYear()} {SITE_NAME}</p>
                    <SiteModeLink
                        mode="personality"
                        className="w-fit underline underline-offset-4 hover:text-foreground"
                    >
                        Use the full layout
                    </SiteModeLink>
                </div>
            </footer>
        </div>
    );
}
