"use client";
import Link from "next/link";
import { dateLabel, money } from "@/lib/portal/format";
import type { Quote } from "@/lib/portal/types";

export const quoteNumber = (q: Quote) => `${q.snapshot.order_number}-Q${q.version}`;
export const quoteExpired = (q: Quote) => q.status === "sent" && new Date(q.valid_until).getTime() < Date.now();

export function quoteState(q: Quote, isLatest: boolean, viewer: "customer" | "staff" = "customer"): { label: string; tone: string } {
  if (q.status === "accepted") return { label: "Accepted", tone: "bg-green-50 text-success ring-green-200" };
  if (q.status === "withdrawn") return { label: "Withdrawn: order changed", tone: "bg-page text-muted ring-line" };
  if (q.status === "replaced" || !isLatest) return { label: "Replaced by a newer quote", tone: "bg-page text-muted ring-line" };
  if (quoteExpired(q)) return { label: "Expired", tone: "bg-red-50 text-danger ring-red-200" };
  return { label: viewer === "staff" ? "Waiting for the customer" : "Waiting for your answer", tone: "bg-plum-soft text-plum ring-plum/20" };
}

// Itemised, frozen view of what was offered.
export function QuoteBody({ quote }: { quote: Quote }) {
  const s = quote.snapshot;
  const rank = { delivery: 0, other: 1, discount: 2 } as const;
  const charges = [...s.charges].sort((a, b) => rank[a.kind] - rank[b.kind]);
  return (
    <table className="w-full text-left text-sm">
      <tbody className="divide-y divide-line">
        {s.items.map((i, idx) => (
          <tr key={idx}>
            <td className="py-2 pr-3">{i.name} <span className="text-muted">× {i.quantity.toLocaleString("en-NG")}</span></td>
            <td className="py-2 text-right font-medium">{money(i.subtotal, "—")}</td>
          </tr>
        ))}
        {charges.map((c, idx) => (
          <tr key={`c${idx}`}>
            <td className="py-2 pr-3 text-muted">{c.label}{c.kind === "discount" && c.discount_type === "percent" ? ` (${c.discount_value}% off)` : ""}</td>
            <td className={`py-2 text-right ${c.kind === "discount" ? "font-semibold text-success" : ""}`}>{c.kind === "discount" ? `− ${money(c.amount)}` : money(c.amount)}</td>
          </tr>
        ))}
        <tr className="border-t-2 border-line">
          <td className="pt-3 font-bold">Total</td>
          <td className="pt-3 text-right text-lg font-extrabold text-plum">{money(quote.total)}</td>
        </tr>
      </tbody>
    </table>
  );
}

type Props = {
  quote: Quote;
  isLatest: boolean;
  viewer: "customer" | "staff";
  busy?: boolean;
  onAccept?: () => void;
  onAskChanges?: () => void;
};

// The quote as it appears in the order chat. For the customer it carries the
// obvious next step: a big Accept button.
export function QuoteCard({ quote, isLatest, viewer, busy, onAccept, onAskChanges }: Props) {
  const state = quoteState(quote, isLatest, viewer);
  const open = quote.status === "sent" && isLatest && !quoteExpired(quote);
  return (
    <div id={`quote-${quote.id}`} className="w-full max-w-md rounded-2xl border-2 border-plum/25 bg-surface p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-plum">Quote {quoteNumber(quote)}</p>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${state.tone}`}>{state.label}</span>
      </div>
      <div className="mt-3"><QuoteBody quote={quote} /></div>
      {quote.note && <p className="mt-3 rounded-lg bg-page px-3 py-2 text-sm text-muted">{quote.note}</p>}
      <p className="mt-3 text-xs text-muted">
        {quote.status === "accepted" && quote.accepted_at ? `Accepted ${dateLabel(quote.accepted_at)}.` : `Valid until ${dateLabel(quote.valid_until)}.`}
      </p>

      {viewer === "customer" && open && (
        <div className="mt-4 space-y-2">
          <button type="button" onClick={onAccept} disabled={busy} className="btn-primary w-full py-3 text-base">{busy ? "Accepting…" : `Accept quote · ${money(quote.total)}`}</button>
          <button type="button" onClick={onAskChanges} className="btn-secondary w-full">Ask for changes</button>
          <p className="text-center text-xs text-muted">Accepting locks this price. Payment is the next step.</p>
        </div>
      )}
      {viewer === "customer" && quote.status === "accepted" && (
        <p className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm font-semibold text-success">Accepted. Next: pay to start production.</p>
      )}
      {viewer === "customer" && quoteExpired(quote) && isLatest && (
        <p className="mt-3 text-sm text-muted">This quote has expired. Message our team and they&apos;ll send a fresh one.</p>
      )}
      {quote.status !== "withdrawn" && (
        <Link href={`${viewer === "staff" ? "/admin" : "/account"}/orders/${quote.order_id}/quote?v=${quote.version}`} className="mt-3 inline-block text-xs font-semibold text-plum hover:underline">View printable quote</Link>
      )}
    </div>
  );
}
