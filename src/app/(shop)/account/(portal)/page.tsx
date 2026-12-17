"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getMyProfile, listMyOrders } from "@/lib/portal/api";
import { dateLabel, humanize, money, STAGES, stageIndex } from "@/lib/portal/format";
import type { Customer, Order } from "@/lib/portal/types";
import { Alert, EmptyState, SkeletonRows } from "@/components/portal/ui";

function itemsSummary(order: Order) {
  const [first, ...rest] = order.order_items;
  if (!first) return "No items";
  return `${first.quantity.toLocaleString("en-NG")} × ${first.product_name}${rest.length ? ` + ${rest.length} more` : ""}`;
}

export default function OrdersPage() {
  const [profile, setProfile] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getMyProfile(), listMyOrders()])
      .then(([p, o]) => { setProfile(p); setOrders(o); })
      .catch((e) => setError(e.message || "We couldn't load your orders."));
  }, []);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{profile?.full_name ? `Welcome, ${profile.full_name.split(" ")[0]}` : "My orders"}</h1>
          <p className="mt-1 text-muted">Follow your quotes and orders, and chat with our team.</p>
        </div>
        <Link href="/categories" className="btn-primary">Place an order</Link>
      </div>

      <div className="mt-8">
        {error ? (
          <Alert>{error}</Alert>
        ) : orders === null ? (
          <SkeletonRows rows={3} height="h-28" />
        ) : orders.length === 0 ? (
          <EmptyState title="No orders yet">
            <p>Add products to your enquiry list and send a request — it will appear here with its own chat.</p>
            <Link href="/categories" className="btn-primary mt-5">Browse products</Link>
          </EmptyState>
        ) : (
          <ul className="space-y-4">
            {orders.map((o) => {
              const stage = stageIndex(o.order_status, o.delivery_status);
              return (
                <li key={o.id}>
                  <Link href={`/account/orders/${o.id}`} className="card block p-5 transition-shadow hover:shadow-[0_8px_28px_rgb(29_27_34/0.12)] sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{o.order_number} · {dateLabel(o.order_date)}</p>
                        <p className="mt-1 text-lg font-bold">{itemsSummary(o)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-plum">{money(o.total_amount)}</p>
                        <p className="text-xs text-muted">{stage >= 0 ? STAGES[stage] : humanize(o.order_status)}</p>
                      </div>
                    </div>
                    <div className="mt-4 flex gap-1" aria-hidden>
                      {STAGES.map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full ${stage >= 0 && i <= stage ? "bg-plum" : "bg-line"}`} />)}
                    </div>
                    <p className="mt-3 text-sm font-semibold text-plum">View order and chat →</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
