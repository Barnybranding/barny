"use client";

import { useState } from "react";
import { NG_STATES, addressProblem, type AddressFields } from "@/lib/addresses";
import { validPhone } from "@/lib/portal/auth";
import { Alert } from "@/components/portal/ui";

// One address: who receives it, how to reach them, and where. Used in the
// address book, at checkout and when changing the address on an order.
export function AddressForm({
  initial, submitLabel, onSubmit, onCancel, offerDefault = false, initialDefault = false,
}: {
  initial: AddressFields;
  submitLabel: string;
  onSubmit: (fields: AddressFields, makeDefault: boolean) => Promise<void>;
  onCancel?: () => void;
  offerDefault?: boolean;
  initialDefault?: boolean;
}) {
  const [f, setF] = useState<AddressFields>(initial);
  const [makeDefault, setMakeDefault] = useState(initialDefault);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof AddressFields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((x) => ({ ...x, [k]: e.target.value }));

  async function submit() {
    const problem = addressProblem(f, validPhone);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      await onSubmit(f, makeDefault);
    } catch (err) {
      setError((err as Error).message || "We couldn't save that address.");
      setBusy(false);
    }
  }

  return (
    <div
      className="space-y-4"
      onKeyDown={(e) => { if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") { e.preventDefault(); void submit(); } }}
    >
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ad-name" className="label">Recipient name</label>
          <input id="ad-name" value={f.recipient_name} onChange={set("recipient_name")} maxLength={100} autoComplete="name" className="field" />
        </div>
        <div>
          <label htmlFor="ad-phone" className="label">Phone number</label>
          <input id="ad-phone" type="tel" value={f.phone} onChange={set("phone")} maxLength={20} autoComplete="tel" className="field" placeholder="0801 234 5678" />
        </div>
      </div>
      <div>
        <label htmlFor="ad-phone2" className="label">Additional phone number <span className="font-normal text-muted">(optional)</span></label>
        <input id="ad-phone2" type="tel" value={f.extra_phone} onChange={set("extra_phone")} maxLength={20} className="field" />
      </div>
      <div>
        <label htmlFor="ad-address" className="label">Street address</label>
        <textarea id="ad-address" rows={2} value={f.address} onChange={set("address")} maxLength={300} className="field" placeholder="House number, street, area, and a landmark if it helps" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ad-state" className="label">State</label>
          <select id="ad-state" value={f.state} onChange={set("state")} className="field">
            <option value="">Choose a state</option>
            {NG_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ad-city" className="label">City / town</label>
          <input id="ad-city" value={f.city} onChange={set("city")} maxLength={80} autoComplete="address-level2" className="field" />
        </div>
      </div>
      {offerDefault && (
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={makeDefault} onChange={(e) => setMakeDefault(e.target.checked)} className="size-4 accent-[var(--color-plum)]" />
          Make this my default address
        </label>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => void submit()} disabled={busy} className="btn-primary">{busy ? "Saving…" : submitLabel}</button>
        {onCancel && <button type="button" onClick={onCancel} disabled={busy} className="btn-secondary">Cancel</button>}
      </div>
    </div>
  );
}
