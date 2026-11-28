import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Create User | Howling Admin",
    description:
        "Create a dashboard account with a username, email, and role for the Howling Moon blog",
};

export default function NewUserLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
