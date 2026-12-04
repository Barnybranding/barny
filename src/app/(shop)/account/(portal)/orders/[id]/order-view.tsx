"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { editOrderItem, getMyOrder } from "@/lib/portal/api";
import { dateLabel, dateTimeLabel, humanize, money } from "@/lib/portal/format";
import type { Order } from "@/lib/portal/types";
import { useAuth } from "@/components/portal/auth-provider";
import { ChatPanel } from "@/components/portal/chat-panel";
import { NextStep } from "@/components/portal/next-step";
import { ReorderButton } from "@/components/portal/reorder-button";
import { ChangeAddress } from "@/components/portal/change-address";
import { PaymentCard } from "@/components/portal/payment-card";
import { StageTracker } from "@/components/portal/stage-tracker";
import { Alert, EmptyState, SkeletonRows, StatusBadge } from "@/components/portal/ui";

export function OrderView({ orderId }: { orderId: string }) {
  const { userId } = useAuth();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    const load = () => getMyOrder(orderId).then((o) => { if (active) setOrder(o); }).catch((e) => { if (active) setError(e.message || "We couldn't load this order."); });
    load();
    // Status and price updates from the team show up without a refresh.
    const timer = setInterval(load, 20000);
    return () => { active = false; clearInterval(timer); };
  }, [orderId, reload]);

  async function change(item: Order["order_items"][number], quantity: number) {
    if (quantity === item.quantity) return;
    if (quantity === 0 && !confirm(`Remove ${item.product_name} from your order?`)) return;
    setBusy(true);
    setNotice(null);
    try {
      await editOrderItem(item.id, quantity);
      setNotice({ tone: "success", text: quantity === 0 ? "Item removed. Your total has been updated." : "Quantity updated. Your total has been updated." });
      setReload((n) => n + 1);
    } catch (e) {
      setNotice({ tone: "error", text: (e as Error).message || "We couldn't change that. Please try again." });
    } finally {
      setBusy(false);
    }
  }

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
  const rank = { delivery: 0, other: 1, discount: 2 } as const;
  const charges = [...(order.order_charges ?? [])].sort((x, y) => (x.kind === y.kind ? x.sort_order - y.sort_order : rank[x.kind] - rank[y.kind]));
  const unpriced = order.order_items.filter((i) => i.unit_price == null).length;
  const canEdit = ["quote_requested", "under_review", "negotiating", "quote_sent"].includes(order.order_status) && !["paid", "partially_paid"].includes(order.payment_status);

  return (
    <div>
      <Link href="/account" className="text-sm font-semibold text-plum hover:underline">← All orders</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Order {dateLabel(order.order_date)}</p>
          <h1 className="text-3xl font-extrabold tracking-tight">{order.order_number}</h1>
        </div>
        <div className="flex flex-col items-end gap-3">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={order.order_status} />
            <StatusBadge status={order.payment_status} />
          </div>
          {order.order_items.length > 0 && <ReorderButton items={order.order_items} />}
        </div>
      </div>

      <NextStep order={order} reloadKey={reload} />

      <section className="card mt-6 p-5 sm:p-6" aria-label="Progress">
        <StageTracker orderStatus={order.order_status} deliveryStatus={order.delivery_status} />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section id="chat" className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold">Chat with our team</h2>
            <p className="mb-4 mt-1 text-sm text-muted">Agree specifications and price here. You can attach photos, logos or PDFs.</p>
            {userId && <ChatPanel orderId={order.id} myUserId={userId} viewer="customer" onOrderChanged={() => setReload((n) => n + 1)} />}
          </section>

          <section className="card overflow-hidden">
            <h2 className="p-5 pb-2 text-lg font-bold sm:px-6">Items and charges</h2>
            {canEdit && <p className="px-5 pb-3 text-sm text-muted sm:px-6">Need less? Change a quantity or remove an item and the total updates straight away.</p>}
            {notice && <div className="px-5 pb-3 sm:px-6"><Alert tone={notice.tone}>{notice.text}</Alert></div>}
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
                      <td className="px-3 py-3">
                        {canEdit ? (
                          <span className="flex items-center gap-2">
                            <input
                              key={`${i.id}-${i.quantity}`}
                              type="number"
                              inputMode="numeric"
                              min={1}
                              defaultValue={i.quantity}
                              disabled={busy}
                              aria-label={`Quantity of ${i.product_name}`}
                              onBlur={(e) => {
                                const q = Math.floor(Number(e.target.value));
                                if (!Number.isFinite(q) || q < 1) { e.target.value = String(i.quantity); return; }
                                void change(i, q);
                              }}
                              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
                              className="field w-20 px-2 py-1.5 text-sm"
                            />
                            {order.order_items.length > 1 && <button type="button" disabled={busy} onClick={() => void change(i, 0)} className="text-xs font-semibold text-danger hover:underline">Remove</button>}
                          </span>
                        ) : i.quantity.toLocaleString("en-NG")}
                      </td>
                      <td className="px-3 py-3 text-right">{money(i.unit_price, "—")}</td>
                      <td className="px-5 py-3 text-right sm:px-6">{money(i.subtotal, "—")}</td>
                    </tr>
                  ))}
                  {charges.map((c) => (
                    <tr key={c.id} className="bg-page/60">
                      <td className="px-5 py-3 text-muted sm:px-6" colSpan={3}>{c.label}{c.kind === "discount" && c.discount_type === "percent" ? ` (${c.discount_value}% off)` : ""}</td>
                      <td className={`px-5 py-3 text-right sm:px-6 ${c.kind === "discount" ? "font-semibold text-success" : ""}`}>{c.kind === "discount" ? `− ${money(c.amount)}` : money(c.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-line bg-page">
                    <td colSpan={3} className="px-5 py-3 text-right font-semibold sm:px-6">{unpriced > 0 ? "Total so far" : "Total"}</td>
                    <td className="px-5 py-3 text-right text-base font-bold text-plum sm:px-6">{money(order.total_amount)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            {!priced && order.total_amount == null ? (
              <p className="px-5 pb-5 pt-3 text-sm text-muted sm:px-6">Prices appear here once our team has agreed them with you.</p>
            ) : unpriced > 0 ? (
              <p className="px-5 pb-5 pt-3 text-sm text-muted sm:px-6">{unpriced} item{unpriced === 1 ? " is" : "s are"} still being priced. The total will grow as our team adds prices.</p>
            ) : null}
          </section>

          {order.notes && (
            <section className="card p-5 sm:p-6">
              <h2 className="text-lg font-bold">Notes</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{order.notes}</p>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <PaymentCard orderId={order.id} paymentStatus={order.payment_status} refreshKey={`${order.order_status}|${order.total_amount}|${reload}`} onChanged={() => setReload((n) => n + 1)} />

          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold">Delivery</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted">Status</dt><dd className="font-semibold">{humanize(order.delivery_status)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Expected</dt><dd className="font-semibold">{dateLabel(order.expected_delivery_date)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Tracking</dt><dd className="font-semibold">{order.tracking_number || "Not assigned"}</dd></div>
              <div>
                <dt className="flex items-center justify-between gap-3 text-muted">
                  Delivery address
                  {!["completed", "cancelled"].includes(order.order_status) && ["not_scheduled", "scheduled", "processing", "ready_for_dispatch"].includes(order.delivery_status) && (
                    <ChangeAddress orderId={order.id} onChanged={() => setReload((n) => n + 1)} />
                  )}
                </dt>
                <dd className="mt-1 whitespace-pre-wrap font-medium">{order.delivery_address || "No address on this order yet."}</dd>
              </div>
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
