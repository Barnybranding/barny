"use client";
import { useEffect, useState } from "react";
import { getPaymentDetails, listOrderPayments, listQuotes } from "@/lib/portal/api";
import { money } from "@/lib/portal/format";
import type { Order, OrderPayment, PaymentDetails, Quote } from "@/lib/portal/types";
import { quoteExpired } from "./quote-card";

type Step = { tone: "action" | "wait" | "done"; title: string; text: string; cta?: { label: string; target: string } };

function decide(order: Order, quotes: Quote[], payments: OrderPayment[], pay: PaymentDetails | null): Step | null {
  if (["cancelled", "completed"].includes(order.order_status)) return null;
  const latest = quotes[0];
  const paid = order.payment_status === "paid";
  const pending = payments.some((p) => p.status === "submitted");

  if (paid) {
    const late = ["in_production", "quality_check", "ready_for_delivery"].includes(order.order_status);
    return { tone: "done", title: late ? "Your order is in progress" : "Payment received. Thank you!", text: "We'll keep you updated here as your order moves through production and delivery." };
  }
  if (pending) return { tone: "wait", title: "We're confirming your payment", text: "You've told us you've paid. We're checking it now and will update you here as soon as it's confirmed." };
  if (pay) return { tone: "action", title: `Next step: pay ${money(pay.amount)} to start production`, text: "Transfer the amount to the account shown, then tap \"I've paid\".", cta: { label: "Go to payment", target: "payment" } };
  if (latest?.status === "sent" && !quoteExpired(latest)) {
    return { tone: "action", title: "Next step: review and accept your quote", text: `Your quote of ${money(latest.total)} is ready. Check it in the chat below, then accept it to move on to payment. Not right? Ask for changes there.`, cta: { label: "Review your quote", target: `quote-${latest.id}` } };
  }
  if (latest?.status === "sent") return { tone: "wait", title: "Your quote has expired", text: "Message our team in the chat below and they'll send you a fresh one." };
  if (latest?.status === "withdrawn") return { tone: "wait", title: "Your order was updated: new quote coming", text: "Something changed on your order, so the earlier quote no longer applies. Our team will send an updated one." };
  if (latest?.status === "accepted") return { tone: "wait", title: "Quote accepted", text: "We're getting your payment details ready." };
  if (order.claimed_by) return { tone: "wait", title: "We're preparing your quote", text: "Our team is reviewing your request. Chat with them below to agree details. You'll get a quote here to accept, and an email." };
  return { tone: "wait", title: "Request received", text: "We'll assign someone to your request shortly and they'll start the conversation below." };
}

// The one thing the customer should do (or wait for) next, at the top of their order.
export function NextStep({ order, reloadKey }: { order: Order; reloadKey?: number }) {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [payments, setPayments] = useState<OrderPayment[]>([]);
  const [pay, setPay] = useState<PaymentDetails | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([listQuotes(order.id), listOrderPayments(order.id), getPaymentDetails(order.id)])
      .then(([q, p, d]) => { if (active) { setQuotes(q); setPayments(p); setPay(d); } })
      .catch(() => {});
    return () => { active = false; };
  }, [order.id, order.order_status, order.payment_status, order.total_amount, reloadKey]);

  const step = decide(order, quotes, payments, pay);
  if (!step) return null;
  const styles = { action: "border-brand bg-brand-soft", wait: "border-line bg-surface", done: "border-green-200 bg-green-50" }[step.tone];

  return (
    <section aria-label="What happens next" className={`mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border-2 p-5 ${styles}`}>
      <div className="min-w-0 flex-1">
        <p className="text-lg font-extrabold tracking-tight">{step.title}</p>
        <p className="mt-1 text-sm text-ink/75">{step.text}</p>
      </div>
      {step.cta && (
        <button
          type="button"
          onClick={() => document.getElementById(step.cta!.target)?.scrollIntoView({ behavior: "smooth", block: "center" })}
          className="btn-primary shrink-0"
        >
          {step.cta.label}
        </button>
      )}
    </section>
  );
}
