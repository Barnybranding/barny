"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getMyOrder } from "@/lib/portal/api";
import { dateLabel, dateTimeLabel, humanize, money } from "@/lib/portal/format";
import type { Order } from "@/lib/portal/types";
import { useAuth } from "@/components/portal/auth-provider";
import { ChatPanel } from "@/components/portal/chat-panel";
import { StageTracker } from "@/components/portal/stage-tracker";
import { Alert, EmptyState, SkeletonRows, StatusBadge } from "@/components/portal/ui";

export function OrderView({ orderId }: { orderId: string }) {
  const { userId } = useAuth();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => getMyOrder(orderId).then((o) => { if (active) setOrder(o); }).catch((e) => { if (active) setError(e.message || "We couldn't load this order."); });
    load();
    // Status and price updates from the team show up without a refresh.
    const timer = setInterval(load, 20000);
    return () => { active = false; clearInterval(timer); };
  }, [orderId]);

  if (error) return <Alert>{error}</Alert>;
  if (order === undefined) return <SkeletonRows rows={3} height="h-28" />;
  if (order === null) {
    return (
      <EmptyState title="We couldn't find that order">
        <p>It may belong to a different account.</p>
        <Link href="/account" className="btn-primary mt-5">Back to my orders</Link>
      </EmptyState>
    );
  }

  const history = [...(order.order_status_history ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const priced = order.order_items.some((i) => i.unit_price != null);
  const charges = [...(order.order_charges ?? [])].sort((x, y) => (x.kind === y.kind ? x.sort_order - y.sort_order : x.kind === "delivery" ? -1 : 1));

  return (
    <div>
      <Link href="/account" className="text-sm font-semibold text-plum hover:underline">← All orders</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Order {dateLabel(order.order_date)}</p>
          <h1 className="text-3xl font-extrabold tracking-tight">{order.order_number}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={order.order_status} />
          <StatusBadge status={order.payment_status} />
        </div>
      </div>

      <section className="card mt-6 p-5 sm:p-6" aria-label="Progress">
        <StageTracker orderStatus={order.order_status} deliveryStatus={order.delivery_status} />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold">Chat with our team</h2>
            <p className="mb-4 mt-1 text-sm text-muted">Agree specifications and price here. You can attach photos, logos or PDFs.</p>
            {userId && <ChatPanel orderId={order.id} myUserId={userId} viewer="customer" />}
          </section>

          <section className="card overflow-hidden">
            <h2 className="p-5 text-lg font-bold sm:px-6">Items and charges</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y border-line bg-page text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3 sm:px-6">Product</th>
                    <th scope="col" className="px-3 py-3">Qty</th>
                    <th scope="col" className="px-3 py-3 text-right">Unit price</th>
                    <th scope="col" className="px-5 py-3 text-right sm:px-6">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {order.order_items.map((i) => (
                    <tr key={i.id}>
                      <td className="px-5 py-3 font-medium sm:px-6">{i.product_name}</td>
                      <td className="px-3 py-3">{i.quantity.toLocaleString("en-NG")}</td>
                      <td className="px-3 py-3 text-right">{money(i.unit_price, "—")}</td>
                      <td className="px-5 py-3 text-right sm:px-6">{money(i.subtotal, "—")}</td>
                    </tr>
                  ))}
                  {charges.map((c) => (
                    <tr key={c.id} className="bg-page/60">
                      <td className="px-5 py-3 text-muted sm:px-6" colSpan={3}>{c.label}</td>
                      <td className="px-5 py-3 text-right sm:px-6">{money(c.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-line bg-page">
                    <td colSpan={3} className="px-5 py-3 text-right font-semibold sm:px-6">Total</td>
                    <td className="px-5 py-3 text-right text-base font-bold text-plum sm:px-6">{money(order.total_amount)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            {!priced && order.total_amount == null && <p className="px-5 pb-5 pt-3 text-sm text-muted sm:px-6">Prices appear here once our team has agreed them with you.</p>}
          </section>

          {order.notes && (
            <section className="card p-5 sm:p-6">
              <h2 className="text-lg font-bold">Notes</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{order.notes}</p>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold">Delivery</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted">Status</dt><dd className="font-semibold">{humanize(order.delivery_status)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Expected</dt><dd className="font-semibold">{dateLabel(order.expected_delivery_date)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Tracking</dt><dd className="font-semibold">{order.tracking_number || "Not assigned"}</dd></div>
              {order.delivery_address && (
                <div><dt className="text-muted">Address</dt><dd className="mt-1 whitespace-pre-wrap font-medium">{order.delivery_address}</dd></div>
              )}
            </dl>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold">History</h2>
            <ol className="mt-4 space-y-4 border-l-2 border-line pl-4">
              {history.map((h) => (
                <li key={h.id} className="relative">
                  <span aria-hidden className="absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full bg-plum" />
                  <p className="text-sm font-semibold">{humanize(h.status)}</p>
                  {h.description && <p className="text-sm text-muted">{h.description}</p>}
                  <p className="mt-0.5 text-xs text-muted">{dateTimeLabel(h.created_at)}</p>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
