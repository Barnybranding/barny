import type { DeliveryStatus, OrderStatus, PaymentStatus } from "./types";

export const money = (value: number | null | undefined, empty = "Quote pending") =>
  value == null ? empty : new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(value);

export const dateLabel = (value: string | null | undefined, empty = "Not set") =>
  value ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(value)) : empty;

export const dateTimeLabel = (value: string) =>
  new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export function timeAgo(iso: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
}

export const humanize = (value: string) => value.replaceAll("_", " ").replace(/^\w/, (c) => c.toUpperCase());

export const ORDER_STATUSES: OrderStatus[] = [
  "quote_requested", "under_review", "negotiating", "quote_sent", "quote_agreed", "artwork_pending", "artwork_review",
  "artwork_approved", "in_production", "quality_check", "ready_for_delivery", "completed", "on_hold", "cancelled",
];
export const PAYMENT_STATUSES: PaymentStatus[] = ["not_set", "quote_pending", "unpaid", "partially_paid", "paid", "refunded", "cancelled"];
export const DELIVERY_STATUSES: DeliveryStatus[] = [
  "not_scheduled", "scheduled", "processing", "ready_for_dispatch", "dispatched", "in_transit", "ready_for_collection",
  "delivered", "delivery_failed", "returned", "cancelled",
];

// Customers see six plain stages; staff keep the detailed statuses.
export const STAGES = ["Quote", "Agreed", "Artwork", "Production", "Delivery", "Complete"] as const;

export function stageIndex(order: OrderStatus, delivery: DeliveryStatus): number {
  switch (order) {
    case "quote_requested": case "under_review": case "negotiating": case "quote_sent": return 0;
    case "quote_agreed": return 1;
    case "artwork_pending": case "artwork_review": case "artwork_approved": return 2;
    case "in_production": case "quality_check": return 3;
    case "ready_for_delivery": return 4;
    case "completed": return 5;
    default:
      return ["dispatched", "in_transit", "ready_for_collection", "delivered"].includes(delivery) ? 4 : -1;
  }
}

export function statusTone(status: string): string {
  if (["completed", "paid", "delivered"].includes(status)) return "bg-green-50 text-success ring-green-200";
  if (["cancelled", "refunded", "delivery_failed", "returned"].includes(status)) return "bg-red-50 text-danger ring-red-200";
  if (["on_hold", "unpaid", "partially_paid"].includes(status)) return "bg-amber-50 text-amber-800 ring-amber-200";
  if (["quote_requested", "under_review", "negotiating", "quote_sent", "quote_pending", "not_set", "not_scheduled"].includes(status)) return "bg-page text-muted ring-line";
  return "bg-plum-soft text-plum ring-plum/20";
}
