"use client";

import { useState } from "react";
import { assignOrder, listAssignableStaff } from "@/lib/portal/api";

type Person = Awaited<ReturnType<typeof listAssignableStaff>>[number];

// Super admins: pick a team member to give an order to. Used on the waiting
// list (assign) and on an order someone already holds (transfer).
export function AssignOrder({
  orderId, orderNumber, heldBy, label, className = "btn-secondary", onDone,
}: {
  orderId: string;
  orderNumber: string;
  heldBy: string | null;
  label?: string;
  className?: string;
  onDone: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function show() {
    setOpen(true);
    setError(null);
    listAssignableStaff().then(setPeople).catch((e) => setError((e as Error).message || "We couldn't load the team."));
  }

  async function pick(p: Person) {
    setBusy(p.user_id);
    setError(null);
    try {
      await assignOrder(orderId, p.user_id);
      setOpen(false);
      onDone(`${orderNumber} now belongs to ${(p.display_name || p.email).trim().split(" ")[0]}.`);
    } catch (e) {
      setError((e as Error).message || "We couldn't assign that order.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <button type="button" onClick={show} className={className}>{label ?? (heldBy ? "Transfer" : "Assign")}</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-4 sm:items-center" onClick={() => !busy && setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label={`Assign ${orderNumber}`} className="card w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold">{heldBy ? "Transfer" : "Assign"} {orderNumber}</h2>
            <p className="mt-1 text-sm text-muted">The customer is told in the chat, and the person you pick is notified.</p>
            {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-danger ring-1 ring-inset ring-red-200">{error}</p>}
            <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto">
              {people === null && !error && <li className="text-sm text-muted">Loading the team…</li>}
              {people?.map((p) => {
                const current = p.user_id === heldBy;
                return (
                  <li key={p.user_id}>
                    <button
                      type="button"
                      disabled={current || busy !== null}
                      onClick={() => pick(p)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5 text-left hover:border-plum disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{p.display_name || p.email}</span>
                        <span className="block text-xs text-muted">{p.role === "super_admin" ? "Admin" : "Agent"} · {Number(p.open_orders)} open {Number(p.open_orders) === 1 ? "order" : "orders"}</span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold text-plum">{current ? "Has it now" : busy === p.user_id ? "Assigning…" : "Choose"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <button type="button" onClick={() => setOpen(false)} disabled={busy !== null} className="btn-secondary mt-4 w-full">Cancel</button>
          </div>
        </div>
      )}
    </>
  );
}
