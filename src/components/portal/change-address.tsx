"use client";

import { useState } from "react";
import { setOrderAddress } from "@/lib/portal/api";
import { AddressPicker } from "@/components/portal/address-picker";
import { Alert } from "@/components/portal/ui";

// Until an order is dispatched, the customer can point it at a different
// saved address (or add a new one). The agent is told in the chat.
export function ChangeAddress({ orderId, onChanged }: { orderId: string; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!address) return setError("Choose an address first.");
    setBusy(true);
    setError(null);
    try {
      await setOrderAddress(orderId, address);
      setOpen(false);
      onChanged();
    } catch (e) {
      setError((e as Error).message || "We couldn't change the address.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => { setOpen(true); setError(null); }} className="text-sm font-semibold text-plum hover:underline">Change</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-4 sm:items-center" onClick={() => !busy && setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="Change delivery address" className="card max-h-[90vh] w-full max-w-lg overflow-y-auto p-5" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold">Change delivery address</h2>
            <p className="mt-1 text-sm text-muted">Our team is told straight away. You can change it until your order is dispatched.</p>
            <div className="mt-4">
              {error && <div className="mb-3"><Alert>{error}</Alert></div>}
              <AddressPicker onChange={setAddress} />
            </div>
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={save} disabled={busy || !address} className="btn-primary">{busy ? "Saving…" : "Use this address"}</button>
              <button type="button" onClick={() => setOpen(false)} disabled={busy} className="btn-secondary">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
