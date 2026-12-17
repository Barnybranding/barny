"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { countUnread, listNotifications, markAllRead, markRead, subscribeNotifications } from "@/lib/portal/api";
import { timeAgo } from "@/lib/portal/format";
import type { AppNotification } from "@/lib/portal/types";
import { useAuth } from "./auth-provider";

export function NotificationBell({ orderHref }: { orderHref: (orderId: string) => string }) {
  const { userId } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const wrap = useRef<HTMLDivElement>(null);

  const refreshCount = useCallback(() => { countUnread().then(setUnread).catch(() => {}); }, []);
  const refreshList = useCallback(() => { listNotifications(20).then(setItems).catch(() => setItems([])); }, []);

  useEffect(() => {
    if (!userId) return;
    refreshCount();
    return subscribeNotifications(userId, () => { refreshCount(); if (open) refreshList(); });
  }, [userId, refreshCount, refreshList, open]);

  useEffect(() => {
    if (!open) return;
    refreshList();
    const onClick = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey); };
  }, [open, refreshList]);

  async function openItem(n: AppNotification) {
    if (!n.read_at) { await markRead(n.id).catch(() => {}); refreshCount(); }
    setOpen(false);
    if (n.order_id) router.push(orderHref(n.order_id));
    else if (n.type.startsWith("enquiry_")) router.push("/admin/enquiries");
  }

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        className="relative grid size-10 place-items-center rounded-full hover:bg-page"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9" /><path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 grid min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-surface shadow-[0_18px_50px_rgb(29_27_34/0.18)]">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-bold">Notifications</p>
            <button type="button" onClick={async () => { await markAllRead().catch(() => {}); refreshCount(); refreshList(); }} className="text-xs font-semibold text-plum hover:underline">
              Mark all read
            </button>
          </div>
          <ul className="max-h-96 divide-y divide-line overflow-y-auto">
            {items === null ? (
              <li className="px-4 py-6 text-center text-sm text-muted">Loading…</li>
            ) : items.length === 0 ? (
              <li className="px-4 py-6 text-center text-sm text-muted">Nothing yet.</li>
            ) : (
              items.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => openItem(n)} className={`block w-full px-4 py-3 text-left hover:bg-page ${n.read_at ? "" : "bg-plum-soft/50"}`}>
                    <p className="text-sm font-semibold">{n.title}</p>
                    {n.body && <p className="mt-0.5 line-clamp-2 text-sm text-muted">{n.body}</p>}
                    <p className="mt-1 text-xs text-muted">{timeAgo(n.created_at)} ago</p>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
