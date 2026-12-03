"use client";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams, usePathname } from "next/navigation";
import { Suspense } from "react";
import { leaveAfterSignOut, signOut } from "@/lib/portal/auth";
import { useAuth } from "./auth-provider";
import { NotificationBell } from "./notification-bell";

type NavItem = { href: string; label: string; active: boolean; superOnly?: boolean };

function Nav() {
  const pathname = usePathname();
  const view = useSearchParams().get("view") ?? "waiting";
  const { role } = useAuth();
  const items: NavItem[] = [
    { href: "/admin?view=waiting", label: "Waiting list", active: pathname === "/admin" && view === "waiting" },
    { href: "/admin?view=mine", label: "My chats", active: pathname === "/admin" && view === "mine" },
    { href: "/admin?view=all", label: "All orders", active: (pathname === "/admin" && view === "all") || pathname.startsWith("/admin/orders"), superOnly: true },
    { href: "/admin/agents", label: "Staff", active: pathname.startsWith("/admin/agents"), superOnly: true },
    { href: "/admin/catalogue", label: "Catalogue", active: pathname.startsWith("/admin/catalogue"), superOnly: true },
    { href: "/admin/settings", label: "Payments", active: pathname.startsWith("/admin/settings"), superOnly: true },
  ];
  return (
    <>
      {items.filter((i) => !i.superOnly || role === "super_admin").map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={i.active ? "page" : undefined}
          className={`whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold ${i.active ? "bg-plum text-white" : "text-muted hover:bg-page hover:text-ink"}`}
        >
          {i.label}
        </Link>
      ))}
      <a href="https://www.barny.online" target="_blank" rel="noopener noreferrer" className="whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold text-muted hover:bg-page hover:text-ink">
        Storefront ↗
      </a>
    </>
  );
}

export function ConsoleFrame({ children }: { children: React.ReactNode }) {
  const { role, email } = useAuth();
  return (
    <div className="min-h-dvh bg-page">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-4 px-4 sm:px-6">
          <Link href="/admin" aria-label="Staff console home" className="shrink-0">
            <Image src="/images/logo.jpg" alt="Barny Branding Co." width={682} height={262} className="h-9 w-auto" />
          </Link>
          <span className="hidden rounded-full bg-plum-soft px-3 py-1 text-xs font-bold text-plum sm:inline">
            {role === "super_admin" ? "Super admin" : "Agent"}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-sm text-muted lg:inline">{email}</span>
            <NotificationBell orderHref={(id) => `/admin/orders/${id}`} />
            <button type="button" onClick={async () => { await signOut(); leaveAfterSignOut("/admin/login"); }} className="btn-secondary px-4 py-2">Sign out</button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-[90rem] px-4 py-6 sm:px-6">
        <nav aria-label="Console" className="flex gap-1 overflow-x-auto rounded-xl bg-surface p-1.5 shadow-[var(--shadow-card)]">
          <Suspense fallback={null}><Nav /></Suspense>
        </nav>
        <main className="mt-6">{children}</main>
      </div>
    </div>
  );
}
