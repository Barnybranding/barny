"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { getPaymentDetails, listOrderPayments, MAX_UPLOAD_BYTES, submitPayment } from "@/lib/portal/api";
import { dateTimeLabel, money } from "@/lib/portal/format";
import type { OrderPayment, PaymentDetails } from "@/lib/portal/types";
import { Alert } from "./ui";


function Copy({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => { try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* ignore */ } }}
      aria-label={`Copy ${label}`}
      className="text-xs font-semibold text-plum hover:underline"
    >
      {done ? "Copied" : "Copy"}
    </button>
  );
}

// Customer-facing payment section for an order. Shows how to pay once the
// price is final, lets the customer say "I've paid" (optionally with a
// screenshot), and follows the team's confirmation.
export function PaymentCard({ orderId, paymentStatus, refreshKey, onChanged }: { orderId: string; paymentStatus: string; refreshKey?: string; onChanged: () => void }) {
  const [details, setDetails] = useState<PaymentDetails | null | undefined>(undefined);
  const [payments, setPayments] = useState<OrderPayment[]>([]);
  const [proof, setProof] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const [d, p] = await Promise.all([getPaymentDetails(orderId), listOrderPayments(orderId)]);
      setDetails(d);
      setPayments(p);
    } catch {
      setDetails(null);
    }
  }, [orderId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load, paymentStatus, refreshKey]);

  const pending = payments.find((p) => p.status === "submitted");
  const lastRejected = !pending ? payments.find((p) => p.status === "rejected") : undefined;
  const confirmed = payments.find((p) => p.status === "confirmed");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await submitPayment(orderId, proof, note.trim());
      setProof(null);
      setNote("");
      if (fileInput.current) fileInput.current.value = "";
      setNotice({ tone: "success", text: "Thank you. We'll confirm your payment shortly." });
      await load();
      onChanged();
    } catch (err) {
      setNotice({ tone: "error", text: (err as Error).message || "We couldn't send that. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  if (details === undefined) return null;

  if (confirmed || paymentStatus === "paid") {
    return (
      <section className="card p-5 sm:p-6">
        <h2 className="text-lg font-bold">Payment</h2>
        <p className="mt-2 rounded-xl bg-green-50 px-4 py-3 text-sm font-semibold text-success ring-1 ring-inset ring-green-200">
          Paid{confirmed ? ` · ${money(confirmed.amount)} confirmed` : ""}{confirmed?.reviewed_at ? ` on ${dateTimeLabel(confirmed.reviewed_at)}` : ""}. Thank you!
        </p>
      </section>
    );
  }

  if (!details && !pending) return null;

  return (
    <section id="payment" className="card p-5 sm:p-6">
      <h2 className="text-lg font-bold">Payment</h2>

      {details && (
        <>
          <p className="mt-1 text-sm text-muted">Your quote is ready. Pay the full amount by bank transfer, then tell us below.</p>
          <p className="mt-4 text-3xl font-extrabold text-plum">{money(details.amount)}</p>
          <dl className="mt-4 divide-y divide-line rounded-xl border border-line text-sm">
            {[
              ["Bank", details.bank_name],
              ["Account name", details.account_name],
              ["Account number", details.account_number],
              ["Description", details.reference],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 px-4 py-3">
                <dt className="text-muted">{k}</dt>
                <dd className="flex items-center gap-3 font-semibold">{v}{(k === "Account number" || k === "Description") && <Copy value={v} label={k.toLowerCase()} />}</dd>
              </div>
            ))}
          </dl>
          {details.instructions && <p className="mt-3 text-sm text-muted">{details.instructions}</p>}
        </>
      )}

      {pending && (
        <p className="mt-4 rounded-xl bg-plum-soft px-4 py-3 text-sm font-semibold text-plum">
          We&apos;ve received your payment notice ({dateTimeLabel(pending.submitted_at)}). We&apos;re confirming it now.
        </p>
      )}

      {lastRejected && (
        <div className="mt-4"><Alert>We couldn&apos;t confirm your last payment{lastRejected.review_note ? `: ${lastRejected.review_note}` : "."} You can send another notice below.</Alert></div>
      )}

      {details && !pending && (
        <form onSubmit={submit} className="mt-5 space-y-3">
          {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
          <div>
            <label htmlFor="pay-proof" className="label">Screenshot of your transfer <span className="font-normal text-muted">(optional, helps us confirm faster)</span></label>
            <input
              id="pay-proof"
              ref={fileInput}
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                if (f && f.size > MAX_UPLOAD_BYTES) { setNotice({ tone: "error", text: "That file is larger than 10 MB." }); e.target.value = ""; return; }
                setProof(f);
              }}
              className="field py-2"
            />
          </div>
          <div>
            <label htmlFor="pay-note" className="label">Note <span className="font-normal text-muted">(optional)</span></label>
            <input id="pay-note" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="e.g. name on the sending account" className="field" />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? "Sending…" : "I've paid"}</button>
          <p className="text-xs text-muted">Only tap this after your transfer has gone through. Our team checks every payment against our account.</p>
        </form>
      )}

    </section>
  );
}
