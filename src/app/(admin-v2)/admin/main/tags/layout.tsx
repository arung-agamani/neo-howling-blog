import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Tags Management | Howling Admin",
    description:
        "Create, edit, merge, and clean up the tags used across your posts",
};

export default function TagsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
