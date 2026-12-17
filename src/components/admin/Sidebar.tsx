"use client";
import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";

import { cn } from "@/utils/index";
import { SIDEBAR_COOKIE, SIDEBAR_COOKIE_MAX_AGE } from "@/utils/sidebar";
import { usePathname } from "next/navigation";
import {
    BarChart3,
    Code2,
    FileText,
    Home,
    Images,
    KeyRound,
    PanelLeftClose,
    PanelLeftOpen,
    Settings,
    Tags,
    Users,
    type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import UserProfile from "./UserProfile";

type SidebarNavItem = {
    label: string;
    href: string;
    icon: LucideIcon;
};

// Sidebar navigation items config
const sidebarNav: SidebarNavItem[] = [
    {
        label: "Dashboard",
        href: "/admin/main",
        icon: Home,
    },
    {
        label: "Posts",
        href: "/admin/main/posts",
        icon: FileText,
    },
    {
        label: "Tags",
        href: "/admin/main/tags",
        icon: Tags,
    },
    {
        label: "Snippets",
        href: "/admin/main/snippets",
        icon: Code2,
    },
    {
        label: "Analytics",
        href: "/admin/main/management/analytics",
        icon: BarChart3,
    },
    {
        label: "API Keys",
        href: "/admin/main/management/api-keys",
        icon: KeyRound,
    },
    {
        label: "Media",
        href: "/admin/main/assets/media",
        icon: Images,
    },
    {
        label: "Users",
        href: "/admin/main/users",
        icon: Users,
    },
    {
        label: "Settings",
        href: "/admin/main/settings",
        icon: Settings,
    },
    {
        label: "Editor",
        href: "/admin/main/editor",
        icon: FileText,
    },
    {
        label: "Go to V1 Admin Dashboard",
        href: "/dashboard",
        icon: Settings,
    },
    {
        label: "Go to User Page",
        href: "/",
        icon: Settings,
    },
];

function SidebarNav({
    collapsed = false,
    onNavigate,
}: {
    collapsed?: boolean;
    onNavigate?: () => void;
}) {
    const pathname = usePathname();

    return (
        <nav className="flex-1 overflow-y-auto overflow-x-hidden">
            <div className="flex flex-col space-y-1 p-4">
                {sidebarNav.map(({ label, href, icon: Icon }) => (
                    <Link
                        key={href}
                        href={href}
                        title={collapsed ? label : undefined}
                        aria-current={pathname === href ? "page" : undefined}
                        className={cn(
                            "flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground w-full",
                            pathname === href
                                ? "bg-accent text-accent-foreground"
                                : "text-muted-foreground",
                        )}
                        onClick={onNavigate}
                    >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span
                            className={cn(
                                "ml-2 overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-200 ease-out",
                                collapsed
                                    ? "max-w-0 opacity-0"
                                    : "max-w-[20rem] opacity-100",
                            )}
                        >
                            {label}
                        </span>
                    </Link>
                ))}
            </div>
        </nav>
    );
}

export default function Sidebar({
    defaultCollapsed = false,
}: {
    defaultCollapsed?: boolean;
}) {
    const [collapsed, setCollapsed] = useState(defaultCollapsed);
    const [open, setOpen] = useState(false);
    const drawerRef = useRef<HTMLDivElement>(null);

    // Close drawer on route change (navigation)
    function handleNavigate() {
        setOpen(false);
    }

    function toggleCollapsed() {
        const next = !collapsed;
        setCollapsed(next);
        document.cookie = `${SIDEBAR_COOKIE}=${
            next ? "1" : "0"
        }; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}; SameSite=Lax`;
    }

    // Close drawer when clicking outside
    useEffect(() => {
        if (!open) return;
        function handleClick(e: MouseEvent) {
            if (
                drawerRef.current &&
                !drawerRef.current.contains(e.target as Node)
            ) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [open]);

    // Prevent scrolling when drawer is open
    useEffect(() => {
        if (open) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
    }, [open]);

    return (
        <>
            {/* Hamburger for mobile */}
            <div className="md:hidden p-2 border-b bg-white flex items-center">
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Open sidebar"
                    onClick={() => setOpen(true)}
                >
                    {/* Chevron Left icon for slide-from-left feel */}
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-7 h-7"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M15 19l-7-7 7-7"
                        />
                    </svg>
                </Button>
                <span className="ml-2 font-bold text-lg tracking-tight">
                    Admin Panel
                </span>
            </div>
            {/* Mobile drawer */}
            <div
                className={cn(
                    "fixed inset-0 z-50 transition-all duration-300 md:hidden",
                    open
                        ? "visible opacity-100"
                        : "invisible opacity-0 pointer-events-none",
                )}
                aria-hidden={!open}
            >
                {/* Overlay */}
                <div
                    className={cn(
                        "absolute inset-0 bg-black/40 transition-opacity duration-300",
                        open ? "opacity-100" : "opacity-0",
                    )}
                    onClick={() => setOpen(false)}
                />
                {/* Drawer */}
                <div
                    ref={drawerRef}
                    className={cn(
                        "absolute left-0 top-0 h-screen w-4/5 max-w-xs bg-white shadow-xl flex flex-col transition-transform duration-300",
                        open ? "translate-x-0" : "-translate-x-full",
                    )}
                >
                    <div className="h-16 flex items-center px-6 border-b">
                        <span className="font-bold text-lg tracking-tight">
                            Admin Panel
                        </span>
                        <Button
                            variant="ghost"
                            className="ml-auto"
                            size="icon"
                            aria-label="Close menu"
                            onClick={() => setOpen(false)}
                        >
                            <span className="sr-only">Close</span>
                            <svg width="20" height="20" viewBox="0 0 20 20">
                                <line
                                    x1="4"
                                    y1="4"
                                    x2="16"
                                    y2="16"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                />
                                <line
                                    x1="16"
                                    y1="4"
                                    x2="4"
                                    y2="16"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                />
                            </svg>
                        </Button>
                    </div>
                    <SidebarNav onNavigate={handleNavigate} />
                    <UserProfile onLogout={handleNavigate} />
                </div>
            </div>
            {/* Sidebar for desktop */}
            <aside
                id="admin-sidebar"
                className={cn(
                    "sticky top-0 h-screen bg-white border-r flex-shrink-0 flex-col hidden md:flex overflow-hidden transition-[width]",
                    collapsed
                        ? "md:w-[4.5rem] [transition-duration:195ms] [transition-timing-function:cubic-bezier(0.4,0,0.6,1)]"
                        : "md:w-64 [transition-duration:225ms] ease-out",
                )}
            >
                <div className="h-16 flex items-center px-4 border-b">
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label={
                            collapsed ? "Expand sidebar" : "Collapse sidebar"
                        }
                        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                        onClick={toggleCollapsed}
                    >
                        {collapsed ? (
                            <PanelLeftOpen className="h-5 w-5" />
                        ) : (
                            <PanelLeftClose className="h-5 w-5" />
                        )}
                    </Button>
                    <span
                        className={cn(
                            "ml-2 overflow-hidden whitespace-nowrap font-bold text-lg tracking-tight transition-[max-width,opacity] duration-200 ease-out",
                            collapsed
                                ? "max-w-0 opacity-0"
                                : "max-w-[12rem] opacity-100",
                        )}
                    >
                        Admin Panel
                    </span>
                </div>
                <SidebarNav collapsed={collapsed} />
                <UserProfile collapsed={collapsed} />
            </aside>
        </>
    );
}
