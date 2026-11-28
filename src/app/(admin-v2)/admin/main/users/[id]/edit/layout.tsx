import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Edit User | Howling Admin",
    description:
        "Update a dashboard account's profile, role, or password",
};

export default function EditUserLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
