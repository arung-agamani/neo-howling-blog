import { Metadata } from "next";

export const metadata: Metadata = {
    title: "API Keys | Howling Admin",
    description: "Create and manage permission-scoped API keys",
};

export default function ApiKeysLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
