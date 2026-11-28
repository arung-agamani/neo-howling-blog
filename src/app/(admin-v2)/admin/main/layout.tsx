import { Metadata } from "next";
import { cookies } from "next/headers";
import Sidebar from "@/components/admin/Sidebar";
import QueryProvider from "@/lib/react-query/QueryProvider";
import { Toaster } from "@/components/ui/toaster";
import { SIDEBAR_COOKIE } from "@/utils/sidebar";

export const metadata: Metadata = {
    title: "Dashboard | Howling Admin",
    description:
        "Admin dashboard overview - view statistics, recent posts, popular tags, and quick actions for managing your blog",
};

export default async function MainAdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const collapsed =
        (await cookies()).get(SIDEBAR_COOKIE)?.value === "1";

    return (
        <QueryProvider>
            <div className="flex flex-col md:flex-row min-h-screen w-full bg-muted">
                {/* Sidebar at top on mobile, left on desktop */}
                <Sidebar defaultCollapsed={collapsed} />
                <div className="flex-1 flex flex-col min-h-0">
                    <main className="flex-1 overflow-auto">{children}</main>
                </div>
            </div>
            <Toaster />
        </QueryProvider>
    );
}
