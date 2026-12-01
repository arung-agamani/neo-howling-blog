import type { Metadata } from "next";
import "./globals.css";
import { PageViewTracker } from "@/hooks/usePageView";

export const metadata: Metadata = {
    title: "Howling Gallery",
    description: "Source of banner images used across the Howling Blog website.",
    openGraph: {
        title: "Howling Gallery",
        description: "Source of banner images used across the Howling Blog website.",
        type: "website",
    },
    icons: {
        icon: "/favicon.png",
    },
};

export default function GalleryLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body>
                <PageViewTracker />
                {children}
            </body>
        </html>
    );
}
