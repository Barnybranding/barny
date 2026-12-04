"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AssignOrder } from "@/components/portal/assign-order";
import { claimQuote, editOrderItem, getOrderStaffNames, getStaffOrder, listOrderPayments, listQuotes, releaseQuote, saveCharges, sendQuote, takeOverQuote, updateItemPrices, updateOrder } from "@/lib/portal/api";
import { DELIVERY_STATUSES, dateLabel, humanize, money, ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/portal/format";
import type { Order, OrderPayment, Quote, StaffName } from "@/lib/portal/types";
import { quoteExpired, quoteNumber, quoteState } from "@/components/portal/quote-card";
import { useAuth } from "@/components/portal/auth-provider";
import { ChatPanel } from "@/components/portal/chat-panel";
import { StaffPayments } from "@/components/portal/staff-payments";
import { Alert, EmptyState, SkeletonRows, StatusBadge } from "@/components/portal/ui";

const MAX_UNIT_PRICE = 10_000_000;
const MAX_FEE = 100_000_000;

type Notice = { tone: "error" | "success"; text: string } | null;

export function OrderWorkspace({ orderId }: { orderId: string }) {
  const { userId, role } = useAuth();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);

  const [status, setStatus] = useState({ order: "", payment: "", delivery: "" });
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [deliveryFee, setDeliveryFee] = useState("");
  const [otherFees, setOtherFees] = useState<{ label: string; amount: string }[]>([]);
  const [discounts, setDiscounts] = useState<{ label: string; type: "fixed" | "percent"; value: string }[]>([]);
  const [expected, setExpected] = useState("");
  const [tracking, setTracking] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  const hydrate = useCallback((o: Order) => {
    setStatus({ order: o.order_status, payment: o.payment_status, delivery: o.delivery_status });
    setPrices(Object.fromEntries(o.order_items.map((i) => [i.id, i.unit_price == null ? "" : String(i.unit_price)])));
    const charges = o.order_charges ?? [];
    const delivery = charges.find((c) => c.kind === "delivery");
    setDeliveryFee(delivery ? String(delivery.amount) : "");
    setOtherFees(charges.filter((c) => c.kind === "other").sort((a, b) => a.sort_order - b.sort_order).map((c) => ({ label: c.label, amount: String(c.amount) })));
    setDiscounts(
      charges.filter((c) => c.kind === "discount").sort((a, b) => a.sort_order - b.sort_order)
        .map((c) => ({ label: c.label, type: c.discount_type ?? "fixed", value: String(c.discount_value ?? c.amount) })),
    );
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

  const [tab, setTab] = useState<"pricing" | "quote" | "status">("pricing");
  const [payments, setPayments] = useState<OrderPayment[]>([]);
  const [staffNames, setStaffNames] = useState<Record<string, StaffName>>({});
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [validDays, setValidDays] = useState("7");
  const [quoteNote, setQuoteNote] = useState("");
  useEffect(() => {
    listQuotes(orderId).then(setQuotes).catch(() => {});
    listOrderPayments(orderId).then(setPayments).catch(() => {});
    getOrderStaffNames(orderId).then((rows) => setStaffNames(Object.fromEntries(rows.map((r) => [r.user_id, r])))).catch(() => {});
  }, [orderId, reload]);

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
  const parseMoney = (raw: string) => (raw.trim() === "" ? 0 : Number(raw));
  const deliveryNumber = parseMoney(deliveryFee);
  const feeNumbers = otherFees.map((f) => parseMoney(f.amount));
  const discountNumbers = discounts.map((d) => parseMoney(d.value));
  const pricesValid = priceNumbers.every((p) => p == null || (p >= 0 && p <= MAX_UNIT_PRICE));
  const feesValid =
    [deliveryNumber, ...feeNumbers].every((n) => !Number.isNaN(n) && n >= 0 && n <= MAX_FEE) &&
    otherFees.every((f) => (f.amount.trim() === "" ? f.label.trim() === "" : f.label.trim() !== "")) &&
    discounts.every((d, i) => !Number.isNaN(discountNumbers[i]) && discountNumbers[i] >= 0 && (d.type === "fixed" || discountNumbers[i] <= 100));
  const chargesTotal = (Number.isNaN(deliveryNumber) ? 0 : deliveryNumber) + feeNumbers.reduce((sum, n) => sum + (Number.isNaN(n) ? 0 : n), 0);
  // Mirrors the database: percentages apply to the items, and discounts never take the total below zero.
  const discountAmounts = discounts.reduce<number[]>((taken, d, i) => {
    const left = lineSum + chargesTotal - taken.reduce((x, y) => x + y, 0);
    const raw = Number.isNaN(discountNumbers[i]) ? 0 : discountNumbers[i];
    return [...taken, Math.max(0, Math.min(d.type === "percent" ? Math.round(lineSum * raw) / 100 : raw, left))];
  }, []);
  const running = lineSum + chargesTotal - discountAmounts.reduce((x, y) => x + y, 0);
  const anyPriced = priceNumbers.some((p) => p != null);
  const amountsOk = pricesValid && [deliveryNumber, ...feeNumbers].every((n) => Number.isNaN(n) || n <= MAX_FEE) && discountNumbers.every((n) => Number.isNaN(n) || n <= MAX_FEE);
  const computedTotal = amountsOk && (anyPriced || chargesTotal > 0) ? Math.round(running * 100) / 100 : null;
  const unpricedCount = priceNumbers.filter((p) => p == null).length;
  const editable = canManage && !["completed", "cancelled"].includes(order.order_status);

  const chargeShape = (list: { kind: string; label: string; amount?: number; discount_type?: string | null; discount_value?: number | null }[]) =>
    JSON.stringify(list.map((c) => (c.kind === "discount" ? [c.kind, c.label, c.discount_type, Number(c.discount_value)] : [c.kind, c.label, Number(c.amount)])));
  const draftCharges = [
    ...(deliveryNumber > 0 ? [{ kind: "delivery" as const, label: "Delivery fee", amount: deliveryNumber }] : []),
    ...otherFees.filter((f) => f.label.trim() && f.amount.trim() !== "").map((f) => ({ kind: "other" as const, label: f.label.trim(), amount: Number(f.amount) })),
    ...discounts.filter((d) => d.value.trim() !== "" && Number(d.value) > 0).map((d) => ({
      kind: "discount" as const, label: d.label.trim() || "Discount", amount: 0, discount_type: d.type, discount_value: Number(d.value),
    })),
  ];
  const storedCharges = [...(order.order_charges ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const chargesChanged = chargeShape(draftCharges) !== chargeShape(storedCharges);
  const pricesChanged = order.order_items.some((i, idx) => (priceNumbers[idx] ?? null) !== i.unit_price);
  const unsaved = chargesChanged || pricesChanged;
  const latestQuote = quotes[0];
  const canQuote = canManage && !unsaved && unpricedCount === 0 && (order.total_amount ?? 0) > 0 && order.payment_status !== "paid" && !["completed", "cancelled"].includes(order.order_status);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const days = Math.floor(Number(validDays));
    if (!Number.isFinite(days) || days < 1 || days > 60) return setNotice({ tone: "error", text: "Choose a validity of 1 to 60 days." });
    if (latestQuote?.status === "sent" && !confirm("This replaces the quote the customer is currently looking at. Send the new one?")) return;
    await run(async () => { await sendQuote(order!.id, days, quoteNote.trim()); setQuoteNote(""); }, "Quote sent. The customer sees it in the chat with an Accept button.");
  }

  async function changeQuantity(item: Order["order_items"][number], quantity: number) {
    if (!order || quantity === item.quantity) return;
    if (quantity === 0 && !confirm(`Remove ${item.product_name} from this order?`)) return;
    await run(async () => {
      // Keep any prices typed but not yet saved, then change the quantity.
      const unit: Record<string, number | null> = {};
      order.order_items.forEach((i, idx) => { unit[i.id] = priceNumbers[idx]; });
      await updateItemPrices(order.order_items, unit);
      await editOrderItem(item.id, quantity);
    }, quantity === 0 ? "Item removed. The total has been recalculated." : "Quantity updated. The total has been recalculated.");
  }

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
    if (!pricesValid) return setNotice({ tone: "error", text: `Unit prices can't be more than ${money(MAX_UNIT_PRICE)}. Check the prices.` });
    if (!feesValid) return setNotice({ tone: "error", text: `Check the fees: each needs a name and an amount between ₦0 and ${money(MAX_FEE)}.` });
    await run(async () => {
      const unit: Record<string, number | null> = {};
      order.order_items.forEach((i, idx) => { unit[i.id] = priceNumbers[idx]; });
      await updateItemPrices(order.order_items, unit);
      // Only touch charges when they changed, so a pending quote is not withdrawn by a plain save.
      if (chargesChanged) await saveCharges(order.id, draftCharges);
      await updateOrder(order.id, {
        order_status: status.order,
        payment_status: status.payment,
        delivery_status: status.delivery,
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
          {isSuper && (unclaimed || !["completed", "cancelled"].includes(order.order_status)) && (
            <AssignOrder orderId={order.id} orderNumber={order.order_number} heldBy={order.claimed_by} label={unclaimed ? "Assign to an agent" : "Transfer"} onDone={(text) => { setNotice({ tone: "success", text }); void load(); }} />
          )}
          {!unclaimed && !mine && isSuper && <button type="button" disabled={busy} onClick={() => run(() => takeOverQuote(order.id), "You've taken over this order.")} className="btn-primary">Take over</button>}
          {!unclaimed && canManage && !["completed", "cancelled"].includes(order.order_status) && (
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
        {unclaimed ? "Not claimed yet — claim it to chat and manage this order." : mine ? "Claimed by you." : `Claimed by ${staffNames[order.claimed_by!]?.first_name || "another agent"}. You're viewing as a super admin.`}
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
            <div className="mt-4 rounded-xl bg-page p-3.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold">Deliver to</p>
                {order.delivery_address && (
                  <button
                    type="button"
                    onClick={() => { void navigator.clipboard?.writeText(order.delivery_address ?? ""); setNotice({ tone: "success", text: "Delivery address copied." }); }}
                    className="text-xs font-semibold text-plum hover:underline"
                  >
                    Copy
                  </button>
                )}
              </div>
              <p className="mt-1.5 whitespace-pre-wrap">{order.delivery_address || "No delivery address on this order yet."}</p>
            </div>
          </section>

          <div className="card overflow-hidden">
            <div role="tablist" aria-label="Order sections" className="flex border-b border-line bg-page/60">
              {([
                ["pricing", "Pricing"],
                ["quote", "Quote & payments"],
                ["status", "Status & delivery"],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`relative flex-1 px-3 py-3.5 text-sm font-semibold ${tab === key ? "bg-surface text-plum shadow-[inset_0_-2px_0_var(--color-plum)]" : "text-muted hover:text-ink"}`}
                >
                  {label}
                  {key === "quote" && payments.some((p) => p.status === "submitted") && <span aria-label="A payment is waiting" className="absolute right-2 top-2 size-2.5 rounded-full bg-danger" />}
                </button>
              ))}
            </div>
            <div className="p-5 sm:p-6">
              <div role="tabpanel" className={tab === "quote" ? "space-y-6" : "hidden"}>
              <StaffPayments orderId={order.id} canManage={canManage} paymentStatus={order.payment_status} onChanged={() => void load()} bare />

              <section aria-label="Quote">
                <h2 className="text-lg font-bold">Quote</h2>
                {latestQuote ? (
                  <p className="mt-2 text-sm">
                    <span className="font-semibold">{quoteNumber(latestQuote)}</span> · {money(latestQuote.total)} ·{" "}
                    <span className="font-semibold">{quoteState(latestQuote, true, "staff").label}</span>
                    {latestQuote.status === "sent" && !quoteExpired(latestQuote) ? ` · valid until ${dateLabel(latestQuote.valid_until)}` : ""}
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-muted">No quote sent yet. Price every item, save, then send the quote. The customer accepts it in the chat, and only then sees how to pay.</p>
                )}
                {canManage && (
                  <form onSubmit={send} className="mt-4 space-y-3">
                    <div className="flex flex-wrap items-end gap-3">
                      <div>
                        <label htmlFor="q-days" className="label">Valid for (days)</label>
                        <input id="q-days" type="number" min={1} max={60} value={validDays} onChange={(e) => setValidDays(e.target.value)} className="field w-24 py-2" />
                      </div>
                      <div className="min-w-48 flex-1">
                        <label htmlFor="q-note" className="label">Note on the quote <span className="font-normal text-muted">(optional)</span></label>
                        <input id="q-note" value={quoteNote} maxLength={500} onChange={(e) => setQuoteNote(e.target.value)} placeholder="e.g. includes one design revision" className="field py-2" />
                      </div>
                    </div>
                    <button type="submit" disabled={!canQuote || busy} className="btn-primary">{latestQuote ? "Send a new quote" : "Send quote to customer"}</button>
                    {!canQuote && (
                      <p className="text-xs text-muted">
                        {unsaved ? "Save your changes first; the quote uses the saved prices." : unpricedCount > 0 ? "Price every item to send a quote." : "Not available for this order right now."}
                      </p>
                    )}
                  </form>
                )}
              </section>

              </div>

          <form onSubmit={save} className={tab === "quote" ? "hidden" : "space-y-5"}>

            <fieldset disabled={!canManage || busy} className="space-y-5">
              <div className={tab === "pricing" ? "space-y-5" : "hidden"}>
              <div>
                <p className="label">Line prices</p>
                {!pricesValid && <p role="alert" className="mb-2 text-xs font-semibold text-danger">A unit price can&apos;t be more than {money(MAX_UNIT_PRICE)}.</p>}
                <ul className="divide-y divide-line rounded-xl border border-line">
                  {order.order_items.map((i, idx) => (
                    <li key={i.id} className="flex items-center justify-between gap-3 p-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{i.product_name}</p>
                        <div className="mt-1 flex items-center gap-2 text-xs text-muted">
                          <label htmlFor={`qty-${i.id}`}>Qty</label>
                          <input
                            id={`qty-${i.id}`}
                            key={`${i.id}-${i.quantity}`}
                            type="number"
                            inputMode="numeric"
                            min={1}
                            defaultValue={i.quantity}
                            disabled={!editable || busy}
                            onBlur={(e) => {
                              const q = Math.floor(Number(e.target.value));
                              if (!Number.isFinite(q) || q < 1) { e.target.value = String(i.quantity); return; }
                              void changeQuantity(i, q);
                            }}
                            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
                            className="field w-20 px-2 py-1 text-xs"
                          />
                          {order.order_items.length > 1 && (
                            <button type="button" disabled={!editable || busy} onClick={() => void changeQuantity(i, 0)} className="font-semibold text-danger hover:underline">Remove</button>
                          )}
                        </div>
                      </div>
                      <div className="flex min-w-0 items-center gap-2">
                        <label htmlFor={`price-${i.id}`} className="sr-only">Unit price for {i.product_name}</label>
                        <input
                          id={`price-${i.id}`}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={MAX_UNIT_PRICE}
                          step="0.01"
                          value={prices[i.id] ?? ""}
                          onChange={(e) => setPrices((p) => ({ ...p, [i.id]: e.target.value }))}
                          placeholder="Unit ₦"
                          className="field w-28 py-2"
                        />
                        <span className="w-24 truncate text-right text-xs text-muted" title={priceNumbers[idx] != null ? money(priceNumbers[idx]! * i.quantity) : undefined}>{priceNumbers[idx] != null ? money(priceNumbers[idx]! * i.quantity) : "—"}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-4 rounded-xl border border-line p-4">
                <p className="label mb-0">Charges <span className="font-normal text-muted">(the customer sees every one)</span></p>
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="text-muted">Items</span>
                  <span className="min-w-0 truncate font-semibold">{!amountsOk ? "Check the amounts" : anyPriced ? money(lineSum) : "Not priced yet"}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label htmlFor="delivery-fee" className="text-sm font-semibold">Delivery fee (₦)</label>
                  <input id="delivery-fee" type="number" inputMode="decimal" min={0} max={MAX_FEE} step="0.01" value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} placeholder="0" className="field w-40 py-2 text-right" />
                </div>
                {otherFees.map((fee, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_8rem_auto] items-center gap-2">
                    <input aria-label="Fee name" value={fee.label} maxLength={80} onChange={(e) => setOtherFees((list) => list.map((f, j) => (j === idx ? { ...f, label: e.target.value } : f)))} placeholder="e.g. Design fee" className="field py-2" />
                    <input aria-label="Fee amount in naira" type="number" inputMode="decimal" min={0} max={MAX_FEE} step="0.01" value={fee.amount} onChange={(e) => setOtherFees((list) => list.map((f, j) => (j === idx ? { ...f, amount: e.target.value } : f)))} placeholder="₦" className="field py-2 text-right" />
                    <button type="button" onClick={() => setOtherFees((list) => list.filter((_, j) => j !== idx))} aria-label="Remove fee" className="px-2 text-muted hover:text-danger">✕</button>
                  </div>
                ))}
                <button type="button" onClick={() => setOtherFees((list) => [...list, { label: "", amount: "" }])} className="text-sm font-semibold text-plum hover:underline">+ Add another fee</button>
                {discounts.map((d, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_5.5rem_6rem_auto] items-center gap-2">
                    <input aria-label="Discount name" value={d.label} maxLength={80} onChange={(e) => setDiscounts((list) => list.map((x, j) => (j === idx ? { ...x, label: e.target.value } : x)))} placeholder="Discount" className="field py-2" />
                    <select aria-label="Discount type" value={d.type} onChange={(e) => setDiscounts((list) => list.map((x, j) => (j === idx ? { ...x, type: e.target.value as "fixed" | "percent" } : x)))} className="field px-2 py-2">
                      <option value="fixed">₦ off</option>
                      <option value="percent">% off</option>
                    </select>
                    <input aria-label="Discount value" type="number" inputMode="decimal" min={0} max={d.type === "percent" ? 100 : undefined} step="0.01" value={d.value} onChange={(e) => setDiscounts((list) => list.map((x, j) => (j === idx ? { ...x, value: e.target.value } : x)))} placeholder={d.type === "percent" ? "%" : "₦"} className="field py-2 text-right" />
                    <button type="button" onClick={() => setDiscounts((list) => list.filter((_, j) => j !== idx))} aria-label="Remove discount" className="px-2 text-muted hover:text-danger">✕</button>
                    <p className="col-span-4 -mt-1 text-right text-xs text-muted">Takes off {amountsOk ? money(discountAmounts[idx] ?? 0) : "—"}{d.type === "percent" ? " (percentage of the items)" : ""}</p>
                  </div>
                ))}
                <button type="button" onClick={() => setDiscounts((list) => [...list, { label: "Discount", type: "percent", value: "" }])} className="block text-sm font-semibold text-plum hover:underline">+ Add a discount</button>
                <div className="flex items-center justify-between border-t border-line pt-3">
                  <span className="shrink-0 font-bold">{unpricedCount > 0 ? "Total so far" : "Total the customer pays"}</span>
                  <span className="text-lg font-extrabold text-plum">{computedTotal != null ? money(computedTotal) : "—"}</span>
                </div>
                {unpricedCount > 0 && <p className="text-xs text-muted">{unpricedCount} item{unpricedCount === 1 ? " is" : "s are"} not priced yet, so the total will grow as you price them.</p>}
                <p className="text-xs text-muted">The total is always the items plus the charges, minus any discount, so nothing is hidden. It&apos;s worked out automatically.</p>
              </div>

              </div>

              <div className={tab === "status" ? "space-y-5" : "hidden"}>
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
                <textarea id="address" rows={4} value={address} onChange={(e) => setAddress(e.target.value)} className="field" />
              </div>
              <div>
                <label htmlFor="notes" className="label">Notes <span className="font-normal text-muted">(the customer can see these)</span></label>
                <textarea id="notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="field" />
              </div>

              </div>

              <button type="submit" className="btn-primary w-full">{busy ? "Saving…" : "Save changes"}</button>
            </fieldset>
            {!canManage && <p className="text-sm text-muted">Claim this order to edit prices and status.</p>}
          </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
