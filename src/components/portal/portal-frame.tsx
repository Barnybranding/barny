"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { leaveAfterSignOut, signOut } from "@/lib/portal/auth";
import { NotificationBell } from "./notification-bell";

const NAV = [
  { href: "/account", label: "My orders", match: (p: string) => p === "/account" || p.startsWith("/account/orders") },
  { href: "/account/profile", label: "My profile", match: (p: string) => p.startsWith("/account/profile") },
];

export function PortalFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="container-page py-6 md:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Account" className="flex gap-1 rounded-full bg-surface p-1 shadow-[var(--shadow-card)]">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={n.match(pathname) ? "page" : undefined}
              className={`rounded-full px-5 py-2 text-sm font-semibold ${n.match(pathname) ? "bg-plum text-white" : "text-muted hover:text-ink"}`}
            >
              {n.label}
            </Link>
          ))}
          <Link href="/categories" className="rounded-full px-5 py-2 text-sm font-semibold text-muted hover:text-ink">Browse products</Link>
        </nav>
        <div className="flex items-center gap-2">
          <NotificationBell orderHref={(id) => `/account/orders/${id}`} />
          <button
            type="button"
            onClick={async () => { await signOut(); leaveAfterSignOut("/"); }}
            className="btn-secondary px-4 py-2"
          >
            Sign out
          </button>
        </div>
      </div>
      <div className="mt-8">{children}</div>
    </div>
  );
}
