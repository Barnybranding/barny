"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { listNotifications, markAllRead, markRead } from "@/lib/portal/api";
import { timeAgo } from "@/lib/portal/format";
import type { AppNotification } from "@/lib/portal/types";
import { Alert, EmptyState, SkeletonRows } from "@/components/portal/ui";

export default function InboxPage() {
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => { listNotifications(100).then(setItems).catch((e) => setError(e.message || "We couldn't load your messages.")); }, []);
  useEffect(load, [load]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Inbox</h1>
          <p className="mt-1 text-muted">Replies and updates from our team.</p>
        </div>
        {items && items.some((n) => !n.read_at) && (
          <button type="button" onClick={async () => { await markAllRead().catch(() => {}); load(); }} className="btn-secondary px-4 py-2">Mark all read</button>
        )}
      </div>
      <div className="mt-6">
        {error ? <Alert>{error}</Alert> : items === null ? <SkeletonRows rows={3} height="h-20" /> : items.length === 0 ? (
          <EmptyState title="You don't have any messages">
            <p>Updates on your orders will show up here.</p>
          </EmptyState>
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {items.map((n) => {
              const body = (
                <>
                  <p className={`text-sm ${n.read_at ? "font-medium" : "font-bold"}`}>{n.title}</p>
                  {n.body && <p className="mt-0.5 text-sm text-muted">{n.body}</p>}
                  <p className="mt-1 text-xs text-muted">{timeAgo(n.created_at)} ago</p>
                </>
              );
              return (
                <li key={n.id} className={n.read_at ? "" : "bg-plum-soft/50"}>
                  {n.order_id ? (
                    <Link href={`/account/orders/${n.order_id}`} onClick={() => { if (!n.read_at) void markRead(n.id); }} className="block px-5 py-4 hover:bg-page">{body}</Link>
                  ) : <div className="px-5 py-4">{body}</div>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
