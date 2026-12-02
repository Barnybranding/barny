"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { claimQuote, getStaffOrder, releaseQuote, takeOverQuote, updateItemPrices, updateOrder } from "@/lib/portal/api";
import { DELIVERY_STATUSES, humanize, money, ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/portal/format";
import type { Order } from "@/lib/portal/types";
import { useAuth } from "@/components/portal/auth-provider";
import { ChatPanel } from "@/components/portal/chat-panel";
import { Alert, EmptyState, SkeletonRows, StatusBadge } from "@/components/portal/ui";

type Notice = { tone: "error" | "success"; text: string } | null;

export function OrderWorkspace({ orderId }: { orderId: string }) {
  const { userId, role } = useAuth();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);

  const [status, setStatus] = useState({ order: "", payment: "", delivery: "" });
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [total, setTotal] = useState("");
  const [expected, setExpected] = useState("");
  const [tracking, setTracking] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  const hydrate = useCallback((o: Order) => {
    setStatus({ order: o.order_status, payment: o.payment_status, delivery: o.delivery_status });
    setPrices(Object.fromEntries(o.order_items.map((i) => [i.id, i.unit_price == null ? "" : String(i.unit_price)])));
    setTotal(o.total_amount == null ? "" : String(o.total_amount));
    setExpected(o.expected_delivery_date ?? "");
    setTracking(o.tracking_number ?? "");
    setAddress(o.delivery_address ?? "");
    setNotes(o.notes ?? "");
  }, []);

  const [reload, setReload] = useState(0);
  const load = useCallback(() => setReload((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    getStaffOrder(orderId)
      .then((o) => { if (active) { setOrder(o); if (o) hydrate(o); } })
      .catch((e) => { if (active) { setNotice({ tone: "error", text: (e as Error).message || "We couldn't load this order." }); setOrder(null); } });
    return () => { active = false; };
  }, [orderId, reload, hydrate]);

  if (order === undefined) return <SkeletonRows rows={3} height="h-28" />;
  if (order === null) {
    return (
      <EmptyState title="Order not found">
        <p>It may be claimed by another agent, or it no longer exists.</p>
        <Link href="/admin" className="btn-primary mt-5">Back to the queue</Link>
      </EmptyState>
    );
  }

  const isSuper = role === "super_admin";
  const mine = order.claimed_by === userId;
  const canManage = isSuper || mine;
  const unclaimed = !order.claimed_by;
  const priceNumbers = order.order_items.map((i) => {
    const raw = prices[i.id];
    return raw === "" || raw == null || Number.isNaN(Number(raw)) ? null : Number(raw);
  });
  const lineSum = order.order_items.reduce((sum, i, idx) => sum + (priceNumbers[idx] ?? 0) * i.quantity, 0);
  const allPriced = priceNumbers.every((p) => p != null);

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true);
    setNotice(null);
    try {
      await action();
      setNotice({ tone: "success", text: success });
      await load();
    } catch (e) {
      setNotice({ tone: "error", text: (e as Error).message || "That didn't work. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!order) return;
    const totalValue = total.trim() === "" ? null : Number(total);
    if (totalValue != null && (Number.isNaN(totalValue) || totalValue < 0)) return setNotice({ tone: "error", text: "Enter a valid total." });
    await run(async () => {
      const unit: Record<string, number | null> = {};
      order.order_items.forEach((i, idx) => { unit[i.id] = priceNumbers[idx]; });
      await updateItemPrices(order.order_items, unit);
      await updateOrder(order.id, {
        order_status: status.order,
        payment_status: status.payment,
        delivery_status: status.delivery,
        total_amount: totalValue,
        expected_delivery_date: expected || null,
        tracking_number: tracking.trim() || null,
        delivery_address: address.trim() || null,
        notes: notes.trim() || null,
      });
    }, "Saved. Status changes are added to the customer's timeline.");
  }

  const customer = order.customers;

  return (
    <div>
      <Link href="/admin" className="text-sm font-semibold text-plum hover:underline">← Queue</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{order.order_number}</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <StatusBadge status={order.order_status} />
            <StatusBadge status={order.payment_status} />
            <StatusBadge status={order.delivery_status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {unclaimed && <button type="button" disabled={busy} onClick={() => run(() => claimQuote(order.id), "You've claimed this request.")} className="btn-primary">Claim this request</button>}
          {!unclaimed && !mine && isSuper && <button type="button" disabled={busy} onClick={() => run(() => takeOverQuote(order.id), "You've taken over this order.")} className="btn-primary">Take over</button>}
          {!unclaimed && canManage && (
            <button
              type="button"
              disabled={busy}
              onClick={() => { if (confirm("Release this request back to the waiting list?")) void run(() => releaseQuote(order.id), "Released to the waiting list."); }}
              className="btn-secondary"
            >
              Release
            </button>
          )}
        </div>
      </div>

      <p className="mt-3 text-sm text-muted">
        {unclaimed ? "Not claimed yet — claim it to chat and manage this order." : mine ? "Claimed by you." : "Claimed by another agent. You're viewing as a super admin."}
      </p>
      {notice && <div className="mt-4"><Alert tone={notice.tone}>{notice.text}</Alert></div>}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_440px]">
        <section className="card h-fit p-5 sm:p-6">
          <h2 className="text-lg font-bold">Chat with {customer?.full_name || "the customer"}</h2>
          <div className="mt-4">
            {userId && (
              <ChatPanel
                orderId={order.id}
                myUserId={userId}
                viewer="staff"
                customerName={customer?.full_name || undefined}
                canSend={canManage}
                disabledReason={unclaimed ? "Claim this request to start chatting." : "Only the agent who claimed this order, or a super admin, can reply."}
              />
            )}
          </div>
        </section>

        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold">Customer</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted">Name</dt><dd className="font-semibold">{customer?.full_name || "—"}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Organisation</dt><dd className="font-semibold">{customer?.company_name || "—"}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Email</dt><dd className="break-all font-semibold">{customer?.email || "—"}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Phone</dt><dd className="font-semibold">{customer?.phone || "—"}</dd></div>
            </dl>
          </section>

          <form onSubmit={save} className="card space-y-5 p-5 sm:p-6">
            <h2 className="text-lg font-bold">Pricing and status</h2>

            <fieldset disabled={!canManage || busy} className="space-y-5">
              <div>
                <p className="label">Line prices</p>
                <ul className="divide-y divide-line rounded-xl border border-line">
                  {order.order_items.map((i, idx) => (
                    <li key={i.id} className="flex items-center justify-between gap-3 p-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{i.product_name}</p>
                        <p className="text-xs text-muted">Qty {i.quantity.toLocaleString("en-NG")}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <label htmlFor={`price-${i.id}`} className="sr-only">Unit price for {i.product_name}</label>
                        <input
                          id={`price-${i.id}`}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="0.01"
                          value={prices[i.id] ?? ""}
                          onChange={(e) => setPrices((p) => ({ ...p, [i.id]: e.target.value }))}
                          placeholder="Unit ₦"
                          className="field w-28 py-2"
                        />
                        <span className="w-24 text-right text-xs text-muted">{priceNumbers[idx] != null ? money(priceNumbers[idx]! * i.quantity) : "—"}</span>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-muted">Lines add up to {allPriced ? money(lineSum) : "—"}</span>
                  <button type="button" disabled={!allPriced} onClick={() => setTotal(String(Math.round(lineSum * 100) / 100))} className="font-semibold text-plum hover:underline disabled:opacity-40">
                    Use as total
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="total" className="label">Order total (₦)</label>
                <input id="total" type="number" inputMode="decimal" min={0} step="0.01" value={total} onChange={(e) => setTotal(e.target.value)} className="field" placeholder="Not set" />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="o-status" className="label">Order status</label>
                  <select id="o-status" value={status.order} onChange={(e) => setStatus((s) => ({ ...s, order: e.target.value }))} className="field">
                    {ORDER_STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="p-status" className="label">Payment</label>
                  <select id="p-status" value={status.payment} onChange={(e) => setStatus((s) => ({ ...s, payment: e.target.value }))} className="field">
                    {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="d-status" className="label">Delivery</label>
                  <select id="d-status" value={status.delivery} onChange={(e) => setStatus((s) => ({ ...s, delivery: e.target.value }))} className="field">
                    {DELIVERY_STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="expected" className="label">Expected delivery</label>
                  <input id="expected" type="date" value={expected} onChange={(e) => setExpected(e.target.value)} className="field" />
                </div>
              </div>

              <div>
                <label htmlFor="tracking" className="label">Tracking number</label>
                <input id="tracking" value={tracking} onChange={(e) => setTracking(e.target.value)} className="field" />
              </div>
              <div>
                <label htmlFor="address" className="label">Delivery address</label>
                <textarea id="address" rows={2} value={address} onChange={(e) => setAddress(e.target.value)} className="field" />
              </div>
              <div>
                <label htmlFor="notes" className="label">Notes <span className="font-normal text-muted">(the customer can see these)</span></label>
                <textarea id="notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="field" />
              </div>

              <button type="submit" className="btn-primary w-full">{busy ? "Saving…" : "Save changes"}</button>
            </fieldset>
            {!canManage && <p className="text-sm text-muted">Claim this order to edit prices and status.</p>}
          </form>
        </div>
      </div>
    </div>
  );
}
