"use client";

import { useEffect, useState } from "react";
import { formatAddress, blankAddress, type SavedAddress } from "@/lib/addresses";
import { listMyAddresses, saveAddress } from "@/lib/portal/api";
import { AddressForm } from "@/components/portal/address-form";
import { Alert } from "@/components/portal/ui";

// Choose one of your saved addresses, or add a new one (it is saved to your
// address book for next time). Reports the chosen address as text, or null.
export function AddressPicker({
  onChange, defaultName = "", defaultPhone = "",
}: {
  onChange: (text: string | null) => void;
  defaultName?: string;
  defaultPhone?: string;
}) {
  const [list, setList] = useState<SavedAddress[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listMyAddresses()
      .then((rows) => {
        setList(rows);
        const pick = rows.find((r) => r.is_default) ?? rows[0] ?? null;
        setSelected(pick?.id ?? null);
        onChange(pick ? formatAddress(pick) : null);
      })
      .catch((e) => setError((e as Error).message || "We couldn't load your addresses."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) return <Alert>{error}</Alert>;
  if (list === null) return <div className="h-24 animate-pulse rounded-xl bg-page" aria-label="Loading your addresses" />;

  async function add(fields: Parameters<typeof saveAddress>[0], makeDefault: boolean) {
    const id = await saveAddress(fields, { makeDefault });
    const rows = await listMyAddresses();
    setList(rows);
    setSelected(id);
    const chosen = rows.find((r) => r.id === id);
    onChange(chosen ? formatAddress(chosen) : null);
    setAdding(false);
  }

  if (list.length === 0 || adding) {
    return (
      <div className="rounded-xl border border-line p-4">
        <p className="mb-4 font-semibold">{list.length === 0 ? "Where should we deliver?" : "Add a new address"}</p>
        <AddressForm
          initial={blankAddress(defaultName, defaultPhone)}
          submitLabel="Save and use this address"
          onSubmit={add}
          onCancel={list.length ? () => setAdding(false) : undefined}
          offerDefault={list.length > 0}
        />
      </div>
    );
  }

  return (
    <div>
      <ul className="space-y-2" role="radiogroup" aria-label="Delivery address">
        {list.map((a) => (
          <li key={a.id}>
            <label className={`flex cursor-pointer gap-3 rounded-xl border p-3.5 text-sm ${selected === a.id ? "border-plum bg-plum-soft" : "border-line hover:border-plum/50"}`}>
              <input
                type="radio" name="delivery-address" checked={selected === a.id}
                onChange={() => { setSelected(a.id); onChange(formatAddress(a)); }}
                className="mt-1 size-4 accent-[var(--color-plum)]"
              />
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2 font-semibold">
                  {a.recipient_name}
                  {a.is_default && <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-plum ring-1 ring-inset ring-plum/30">Default</span>}
                </span>
                <span className="mt-0.5 block text-muted">{a.address}</span>
                <span className="block text-muted">{a.city}, {a.state}</span>
                <span className="block text-muted">{a.phone}{a.extra_phone ? ` / ${a.extra_phone}` : ""}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setAdding(true)} className="mt-3 text-sm font-semibold text-plum hover:underline">+ Add a new address</button>
    </div>
  );
}
