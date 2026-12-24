
"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    ClipboardList,
    FileText,
    Receipt,
    Settings,
    Menu,
} from "lucide-react";

const navigation = [
    {
        label: "Onboarding",
        href: "/dashboard/submissions",
        icon: ClipboardList
    },

    {
        label: "Proposals",
        href: "/dashboard/proposals",
        icon: FileText
    },
        {
            label: "Invoices",
            href: "/dashboard/invoices",
            icon: Receipt,
        },
    {
        label: "Payment settings",
        href: "/dashboard/settings/payments",
        icon: Settings,
        exact: true,
    },
];

export function DashboardShell({
    children,
    email,
    signOut,
}: {
    children: ReactNode;
    email: string;
    signOut: ReactNode;
}) {
    const pathname = usePathname();

    return (
        <div className="min-h-screen bg-background text-foreground">
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r bg-sidebar lg:flex">
                <div className="flex h-16 items-center gap-3 border-b px-6">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-[#252525] font-bold text-[#D6B449]">
                        Z
                    </div>
                    <span className="text-lg font-semibold tracking-tight">
                        ZicodeFlow
                    </span>
                </div>

                <div className="flex-1 space-y-1 p-4">
                    <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Workspace
                    </p>

                    {navigation.map((item) => {
                        const Icon = item.icon;
                        const active = item.exact
                            ? pathname === item.href
                            : false;

                        return (
                            <Link
                                key={item.label}
                                href={item.href}
                                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${active
                                    ? "bg-accent text-accent-foreground"
                                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                    }`}
                            >
                                <Icon className="size-4" />
                                {item.label}
                            </Link>
                        );
                    })}
                </div>

                <div className="border-t p-4">
                    <p className="truncate text-xs text-muted-foreground">
                        Signed in as
                    </p>
                    <p className="truncate text-sm font-medium">{email}</p>
                    <div className="mt-3">{signOut}</div>
                </div>
            </aside>

            <div className="lg:pl-64">
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur sm:px-6 lg:px-8">
                    <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-lg bg-[#252525] font-bold text-[#D6B449] lg:hidden">
                            Z
                        </div>
                        <span className="font-semibold lg:hidden">ZicodeFlow</span>
                        <span className="hidden text-sm text-muted-foreground lg:block">
                            Workspace
                        </span>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="hidden max-w-56 truncate text-sm text-muted-foreground sm:block">
                            {email}
                        </span>
                        <div className="lg:hidden">{signOut}</div>
                    </div>
                </header>

                <div className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
                    {children}
                </div>
            </div>
        </div>
    );
}
