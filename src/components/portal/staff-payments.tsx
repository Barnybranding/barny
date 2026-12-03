"use client";
import { useCallback, useEffect, useState } from "react";
import { listOrderPayments, reviewPayment } from "@/lib/portal/api";
import { dateTimeLabel, money } from "@/lib/portal/format";
import type { OrderPayment } from "@/lib/portal/types";
import { Alert } from "./ui";

const SAFE_URL = /^https:\/\/res\.cloudinary\.com\//;

// Staff view of the customer's "I've paid" notices. The agent checks the money
// in the OPay app, then confirms (order becomes paid) or rejects with a reason.
export function StaffPayments({ orderId, canManage, paymentStatus, onChanged, bare = false }: { orderId: string; canManage: boolean; paymentStatus: string; onChanged: () => void; bare?: boolean }) {
  const [payments, setPayments] = useState<OrderPayment[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => { listOrderPayments(orderId).then(setPayments).catch(() => setPayments([])); }, [orderId]);
  useEffect(() => { load(); }, [load, paymentStatus]);

  async function review(p: OrderPayment, approve: boolean) {
    let reason = "";
    if (approve) {
      if (!confirm(`Confirm you have received ${money(p.amount)} in the OPay account? The order will be marked paid.`)) return;
    } else {
      const answer = prompt("Why can't you accept this payment? The customer will see this.");
      if (!answer?.trim()) return;
      reason = answer.trim();
    }
    setBusy(p.id);
    setError(null);
    try {
      await reviewPayment(p.id, approve, reason);
      load();
      onChanged();
    } catch (e) {
      setError((e as Error).message || "That didn't work. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  if (payments === null || (payments.length === 0 && paymentStatus !== "paid")) return null;

  return (
    <section className={bare ? "" : "card p-5 sm:p-6"}>
      <h2 className="text-lg font-bold">Payments</h2>
      {error && <div className="mt-3"><Alert>{error}</Alert></div>}
      <ul className="mt-3 space-y-3">
        {payments.map((p) => (
          <li key={p.id} className="rounded-xl border border-line p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">{money(p.amount)}</span>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${p.status === "confirmed" ? "bg-green-50 text-success" : p.status === "rejected" ? "bg-red-50 text-danger" : "bg-plum-soft text-plum"}`}>
                {p.status === "submitted" ? "Waiting for you" : p.status === "confirmed" ? "Confirmed" : "Rejected"}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">Sent {dateTimeLabel(p.submitted_at)}</p>
            {p.note && <p className="mt-2">&ldquo;{p.note}&rdquo;</p>}
            {p.proof_url && SAFE_URL.test(p.proof_url) && (
              <a href={p.proof_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-semibold text-plum hover:underline">View transfer screenshot ↗</a>
            )}
            {p.review_note && <p className="mt-2 text-muted">Reason given: {p.review_note}</p>}
            {p.status === "submitted" && canManage && (
              <div className="mt-3 flex gap-2">
                <button type="button" disabled={busy === p.id} onClick={() => void review(p, true)} className="btn-primary px-4 py-2">Confirm received</button>
                <button type="button" disabled={busy === p.id} onClick={() => void review(p, false)} className="btn-secondary px-4 py-2">Reject</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {payments.length > 0 && <p className="mt-3 text-xs text-muted">Check the amount in your OPay app before confirming.</p>}
    </section>
  );
}
