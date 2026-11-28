import { Metadata } from "next";

export const metadata: Metadata = {
    title: "User Details | Howling Admin",
    description:
        "View a dashboard account's profile details, role, and activity",
};

export default function UserDetailLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
