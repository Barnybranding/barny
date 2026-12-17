"use client";
import Link from "next/link";
import { useState } from "react";
import { reorder, type ReorderResult } from "@/lib/portal/reorder";
import type { OrderItem } from "@/lib/portal/types";
import { CartIcon } from "@/components/icons";
import { Alert } from "./ui";

// "Order again": copies a past order's items into the enquiry list.
export function ReorderButton({ items }: { items: Pick<OrderItem, "product_name" | "quantity">[] }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ReorderResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      setResult(await reorder(items));
    } catch {
      setError("We couldn't add those items. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button type="button" onClick={run} disabled={busy} className="btn-secondary gap-2"><CartIcon className="size-5" /> {busy ? "Adding…" : "Order again"}</button>
      {error && <Alert>{error}</Alert>}
      {result && (
        <div className="max-w-sm text-right text-sm">
          {result.added > 0 && (
            <p className="font-semibold text-success">
              Added {result.added} item{result.added === 1 ? "" : "s"} to your enquiry list. <Link href="/cart" className="text-plum underline">Review and send</Link>
            </p>
          )}
          {result.missing.length > 0 && (
            <p className="mt-1 text-muted">
              {result.added === 0 ? "None of these items are available any more" : `${result.missing.length} item${result.missing.length === 1 ? " is" : "s are"} no longer available`}: {result.missing.join(", ")}. Message our team if you need something similar.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
