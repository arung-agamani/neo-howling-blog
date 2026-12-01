import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Analytics | Howling Admin",
    description:
        "Site traffic, post performance, traffic sources and reader engagement",
};

export default function AnalyticsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
