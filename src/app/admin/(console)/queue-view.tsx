"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AssignOrder } from "@/components/portal/assign-order";
import { claimQuote, listAllOrders, listMyClaimedOrders, listStaff, listWaitingQuotes } from "@/lib/portal/api";
import { dateLabel, money, timeAgo } from "@/lib/portal/format";
import type { Order } from "@/lib/portal/types";
import { useAuth } from "@/components/portal/auth-provider";
import { Alert, EmptyState, SkeletonRows, StatusBadge } from "@/components/portal/ui";

type View = "waiting" | "mine" | "all";

const TITLES: Record<View, { title: string; blurb: string }> = {
  waiting: { title: "Waiting list", blurb: "New quote requests nobody has picked up yet. Oldest first." },
  mine: { title: "My chats", blurb: "Requests you've claimed and are working on." },
  all: { title: "All orders", blurb: "Every order across the business." },
};

function waitTone(iso: string) {
  const minutes = (Date.now() - new Date(iso).getTime()) / 60000;
  return minutes > 240 ? "text-danger" : minutes > 60 ? "text-amber-700" : "text-muted";
}

function itemsSummary(o: Order) {
  const [first, ...rest] = o.order_items;
  return first ? `${first.quantity.toLocaleString("en-NG")} × ${first.product_name}${rest.length ? ` + ${rest.length} more` : ""}` : "No items";
}

export function QueueView() {
  const params = useSearchParams();
  const router = useRouter();
  const { userId, role } = useAuth();
  const requested = (params.get("view") ?? "waiting") as View;
  const view: View = requested === "all" && role !== "super_admin" ? "waiting" : (["waiting", "mine", "all"].includes(requested) ? requested : "waiting");

  // Rows are tagged with the view they were loaded for, so switching tabs
  // shows the loading state again without resetting state inside an effect.
  const [data, setData] = useState<{ view: View; rows: Order[] } | null>(null);
  const orders = data && data.view === view ? data.rows : null;
  const [error, setError] = useState<string | null>(null);
  // Super admins see who holds each order, by first name.
  const [names, setNames] = useState<Record<string, string>>({});
  useEffect(() => {
    if (role !== "super_admin") return;
    listStaff().then((rows) => setNames(Object.fromEntries(rows.map((m) => [m.user_id, (m.display_name || m.email).trim().split(" ")[0]])))).catch(() => {});
  }, [role]);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchRows = () => {
      const request = view === "waiting" ? listWaitingQuotes() : view === "mine" ? listMyClaimedOrders() : listAllOrders();
      request
        .then((rows) => { if (active) { setData({ view, rows }); setError(null); } })
        .catch((e) => { if (active) setError((e as Error).message || "We couldn't load orders."); });
    };
    fetchRows();
    const timer = setInterval(fetchRows, 30000);
    const onVisible = () => { if (document.visibilityState === "visible") fetchRows(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { active = false; clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [view, reload]);

  async function claim(orderId: string) {
    setClaiming(orderId);
    setError(null);
    try {
      await claimQuote(orderId);
      router.push(`/admin/orders/${orderId}`);
    } catch (e) {
      setError((e as Error).message || "Someone else may have claimed this request.");
      setClaiming(null);
      setReload((n) => n + 1);
    }
  }

  const { title, blurb } = TITLES[view];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted">{blurb}</p>
        </div>
        {orders && <p className="text-sm font-semibold text-muted">{orders.length} {orders.length === 1 ? "order" : "orders"}</p>}
      </div>

      <div className="mt-6 space-y-3">
        {error && <Alert>{error}</Alert>}
        {orders === null && !error ? (
          <SkeletonRows rows={4} />
        ) : orders && orders.length === 0 ? (
          <EmptyState title={view === "waiting" ? "The waiting list is clear" : "Nothing here yet"}>
            {view === "waiting" ? "New quote requests will appear here as soon as customers send them." : "Orders will appear here when there are some."}
          </EmptyState>
        ) : (
          orders?.map((o) => {
            const mine = o.claimed_by === userId;
            return (
              <article key={o.id} className="card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/orders/${o.id}`} className="font-bold hover:text-plum">{o.order_number}</Link>
                    <StatusBadge status={o.order_status} />
                    {!o.claimed_by && <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-danger ring-1 ring-inset ring-red-200">● Pending quote</span>}
                    {view !== "waiting" && (
                      <span className="rounded-full bg-page px-2.5 py-1 text-xs font-semibold text-muted ring-1 ring-inset ring-line">
                        {o.claimed_by ? (mine ? "Yours" : names[o.claimed_by] ?? "Another agent") : "Unclaimed"}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 truncate text-sm">{itemsSummary(o)}</p>
                  <p className="mt-0.5 truncate text-sm text-muted">
                    {o.customers?.full_name || "Customer"}{o.customers?.company_name ? ` · ${o.customers.company_name}` : ""}{o.customers?.email ? ` · ${o.customers.email}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-5">
                  <div className="text-right text-sm">
                    <p className="font-semibold">{money(o.total_amount, "No price yet")}</p>
                    {view === "waiting" ? (
                      <p className={`text-xs font-semibold ${waitTone(o.order_date)}`}>Waiting {timeAgo(o.order_date)}</p>
                    ) : (
                      <p className="text-xs text-muted">{dateLabel(o.order_date)}</p>
                    )}
                  </div>
                  {role === "super_admin" && (!o.claimed_by || !["completed", "cancelled"].includes(o.order_status)) && (
                    <AssignOrder orderId={o.id} orderNumber={o.order_number} heldBy={o.claimed_by} className="btn-secondary px-5 py-2.5" onDone={() => setReload((n) => n + 1)} />
                  )}
                  {!o.claimed_by ? (
                    <button type="button" onClick={() => claim(o.id)} disabled={claiming === o.id} className="btn-primary px-5 py-2.5">
                      {claiming === o.id ? "Claiming…" : "Claim"}
                    </button>
                  ) : (
                    <Link href={`/admin/orders/${o.id}`} className="btn-secondary px-5 py-2.5">{mine ? "Open" : "View"}</Link>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
