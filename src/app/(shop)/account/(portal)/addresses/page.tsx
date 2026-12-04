"use client";
import { useCallback, useEffect, useState } from "react";
import { blankAddress, type SavedAddress } from "@/lib/addresses";
import { deleteAddress, getMyProfile, listMyAddresses, makeDefaultAddress, saveAddress } from "@/lib/portal/api";
import { AddressForm } from "@/components/portal/address-form";
import { Alert, EmptyState, SkeletonRows } from "@/components/portal/ui";

type Editing = { id: string | null; address: SavedAddress | null } | null;

export default function AddressesPage() {
  const [list, setList] = useState<SavedAddress[] | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [me, setMe] = useState({ name: "", phone: "" });
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  const load = useCallback(() => {
    listMyAddresses().then(setList).catch((e) => setMessage({ tone: "error", text: (e as Error).message || "We couldn't load your addresses." }));
  }, []);
  useEffect(() => {
    load();
    getMyProfile().then((p) => p && setMe({ name: p.full_name ?? "", phone: p.phone ?? "" })).catch(() => {});
  }, [load]);

  async function act(fn: () => Promise<unknown>, success: string) {
    setMessage(null);
    try {
      await fn();
      setMessage({ tone: "success", text: success });
      load();
    } catch (e) {
      setMessage({ tone: "error", text: (e as Error).message || "Something went wrong." });
    }
  }

  return (
    <div className="max-w-2xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Address book</h1>
          <p className="mt-1 text-muted">Save the places you want orders delivered to, and pick one when you order.</p>
        </div>
        {!editing && list && list.length > 0 && <button type="button" onClick={() => setEditing({ id: null, address: null })} className="btn-primary">Add a new address</button>}
      </div>

      <div className="mt-6 space-y-4">
        {message && <Alert tone={message.tone}>{message.text}</Alert>}

        {editing && (
          <div className="card p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-bold">{editing.id ? "Edit address" : "New address"}</h2>
            <AddressForm
              initial={editing.address ?? blankAddress(me.name, me.phone)}
              submitLabel={editing.id ? "Save changes" : "Save address"}
              offerDefault={!editing.address?.is_default}
              onCancel={() => setEditing(null)}
              onSubmit={async (fields, makeDefault) => {
                await saveAddress(fields, { id: editing.id ?? undefined, makeDefault });
                setEditing(null);
                setMessage({ tone: "success", text: "Address saved." });
                load();
              }}
            />
          </div>
        )}

        {list === null ? (
          message ? null : <SkeletonRows rows={2} height="h-28" />
        ) : list.length === 0 && !editing ? (
          <EmptyState title="No saved addresses yet">
            <p>Add one now and it will be ready the next time you request a quote.</p>
            <button type="button" onClick={() => setEditing({ id: null, address: null })} className="btn-primary mt-5">Add an address</button>
          </EmptyState>
        ) : (
          <ul className="space-y-3">
            {list.map((a) => (
              <li key={a.id} className="card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 text-sm">
                    <p className="flex flex-wrap items-center gap-2 font-bold">
                      {a.recipient_name}
                      {a.is_default && <span className="rounded-full bg-plum-soft px-2.5 py-0.5 text-xs font-semibold text-plum">Default</span>}
                    </p>
                    <p className="mt-1 text-muted">{a.address}</p>
                    <p className="text-muted">{a.city}, {a.state}</p>
                    <p className="text-muted">{a.phone}{a.extra_phone ? ` / ${a.extra_phone}` : ""}</p>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
                    <button type="button" onClick={() => setEditing({ id: a.id, address: a })} className="text-plum hover:underline">Edit</button>
                    {!a.is_default && <button type="button" onClick={() => act(() => makeDefaultAddress(a.id), "Default address updated.")} className="text-plum hover:underline">Set as default</button>}
                    <button
                      type="button"
                      onClick={() => { if (confirm("Delete this address? Orders you've already placed keep the address they were sent with.")) void act(() => deleteAddress(a.id), "Address deleted."); }}
                      className="text-danger hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
