"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { listQuotes } from "@/lib/portal/api";
import { dateLabel } from "@/lib/portal/format";
import type { Quote } from "@/lib/portal/types";
import { QuoteBody, quoteNumber, quoteState } from "@/components/portal/quote-card";
import { Alert, SkeletonRows } from "@/components/portal/ui";
import { SITE } from "@/lib/site";

// A clean one-page quote the customer can print or save as a PDF.
export function QuoteDocument({ orderId, backHref, backLabel, viewer = "customer" }: { orderId: string; backHref?: string; backLabel?: string; viewer?: "customer" | "staff" }) {
  const version = Number(useSearchParams().get("v"));
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { listQuotes(orderId).then(setQuotes).catch((e) => setError(e.message || "We couldn't load this quote.")); }, [orderId]);

  if (error) return <Alert>{error}</Alert>;
  if (!quotes) return <SkeletonRows rows={3} height="h-28" />;
  const quote = quotes.find((q) => q.version === version) ?? quotes[0];
  if (!quote) return <Alert>There&apos;s no quote on this order yet.</Alert>;
  const state = quoteState(quote, quote.version === quotes[0].version, viewer);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link href={backHref ?? `/account/orders/${orderId}`} className="text-sm font-semibold text-plum hover:underline">{backLabel ?? "← Back to your order"}</Link>
        <button type="button" onClick={() => window.print()} className="btn-primary px-5 py-2.5">Print or save as PDF</button>
      </div>
      <article className="card p-6 sm:p-8 print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
          <Image src="/images/logo.jpg" alt={SITE.name} width={682} height={262} className="h-12 w-auto" />
          <div className="text-right text-sm">
            <p className="text-xs font-bold uppercase tracking-wide text-plum">Quote</p>
            <p className="text-xl font-extrabold">{quoteNumber(quote)}</p>
            <p className="text-muted">Issued {dateLabel(quote.created_at)}</p>
            <p className="text-muted">Valid until {dateLabel(quote.valid_until)}</p>
            <p className="mt-1 font-semibold">{state.label}</p>
          </div>
        </div>
        {quote.snapshot.delivery_address && (
          <div className="mt-5 text-sm"><p className="font-semibold">Delivery address</p><p className="mt-1 whitespace-pre-wrap text-muted">{quote.snapshot.delivery_address}</p></div>
        )}
        <div className="mt-6"><QuoteBody quote={quote} /></div>
        {quote.note && <p className="mt-5 text-sm text-muted">{quote.note}</p>}
        <div className="mt-8 border-t border-line pt-4 text-xs text-muted">
          <p>Prices are in Nigerian naira. Production starts once the quote is accepted and payment is confirmed. Please see our terms at www.barny.online/terms.</p>
          <p className="mt-1">{SITE.name} · {SITE.phone} · {SITE.email}</p>
        </div>
      </article>
    </div>
  );
}
