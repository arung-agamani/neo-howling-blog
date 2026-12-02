import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Snippets | Howling Admin",
    description: "Browse and delete code snippets",
};

export default function SnippetsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
