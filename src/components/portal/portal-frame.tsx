"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { countUnread, subscribeNotifications } from "@/lib/portal/api";
import { leaveAfterSignOut, signOut } from "@/lib/portal/auth";
import { useAuth } from "./auth-provider";

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

const NAV = [
  { href: "/account/profile", label: "My account", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6", match: (p: string) => p.startsWith("/account/profile") },
  { href: "/account/addresses", label: "Address book", icon: "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5", match: (p: string) => p.startsWith("/account/addresses") },
  { href: "/account", label: "Orders", icon: "M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2", match: (p: string) => p === "/account" || p.startsWith("/account/orders") },
  { href: "/account/inbox", label: "Inbox", icon: "M3 6h18v12H3zM3 7l9 6 9-6", match: (p: string) => p.startsWith("/account/inbox") },
  { href: "/categories", label: "Browse products", icon: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", match: () => false },
];

export function PortalFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { userId } = useAuth();
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(() => { countUnread().then(setUnread).catch(() => {}); }, []);
  useEffect(() => {
    if (!userId) return;
    refresh();
    return subscribeNotifications(userId, refresh);
  }, [userId, refresh, pathname]);

  return (
    <div className="container-page py-6 md:py-10">
      <div className="grid gap-6 lg:grid-cols-[17rem_1fr] lg:items-start print:block">
        <nav aria-label="Account" className="card overflow-hidden lg:sticky lg:top-24">
          <ul className="flex overflow-x-auto lg:block lg:divide-y lg:divide-line">
            {NAV.map((n) => {
              const active = n.match(pathname);
              return (
                <li key={n.href} className="shrink-0 lg:shrink">
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 px-5 py-3.5 text-sm font-semibold ${active ? "bg-plum-soft text-plum" : "text-ink hover:bg-page"}`}
                  >
                    {icon(n.icon)}
                    <span>{n.label}</span>
                    {n.href === "/account/inbox" && unread > 0 && (
                      <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="hidden border-t border-line lg:block">
            <button
              type="button"
              onClick={async () => { await signOut(); leaveAfterSignOut("/"); }}
              className="w-full px-5 py-4 text-center text-sm font-bold text-brand hover:bg-page"
            >
              Sign out
            </button>
          </div>
        </nav>

        <div className="min-w-0">
          {children}
          <div className="no-print mt-8 lg:hidden">
            <button
              type="button"
              onClick={async () => { await signOut(); leaveAfterSignOut("/"); }}
              className="btn-secondary w-full"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
