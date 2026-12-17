import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Profile | Howling Admin",
    description: "Manage your avatar, personal details and password",
};

export default function ProfileLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
