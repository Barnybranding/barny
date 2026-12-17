"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { clampQuantity, clearCart, removeFromCart, updateCartItem, useCart, type CartItem } from "@/lib/cart";
import { getSupabase } from "@/lib/supabase-browser";
import { AddressPicker } from "@/components/portal/address-picker";
import { ArrowRightIcon, TrashIcon } from "@/components/icons";

function CartLine({ item }: { item: CartItem }) {
  return (
    <li className="flex gap-4 py-5">
      <Link href={`/products/${item.slug}`} className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-page sm:size-24">
        {item.image && <Image src={item.image} alt="" fill sizes="96px" className="object-cover" />}
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Link href={`/products/${item.slug}`} className="font-semibold hover:text-plum">{item.name}</Link>
            <p className="text-xs text-muted">{item.categoryName}</p>
          </div>
          <button type="button" onClick={() => removeFromCart(item.productId)} className="flex items-center gap-1 text-sm text-danger hover:underline" aria-label={`Remove ${item.name}`}>
            <TrashIcon /> <span className="hidden sm:inline">Remove</span>
          </button>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-[8rem_1fr]">
          <div>
            <label htmlFor={`q-${item.productId}`} className="text-xs font-semibold text-muted">Quantity</label>
            <input
              id={`q-${item.productId}`}
              type="number"
              inputMode="numeric"
              min={1}
              max={100000}
              key={item.quantity}
              defaultValue={item.quantity}
              onBlur={(e) => updateCartItem(item.productId, { quantity: clampQuantity(Number(e.target.value)) })}
              className="field mt-1 py-2"
            />
          </div>
          <div>
            <label htmlFor={`n-${item.productId}`} className="text-xs font-semibold text-muted">Details</label>
            <textarea
              id={`n-${item.productId}`}
              rows={2}
              maxLength={1000}
              defaultValue={item.notes}
              onBlur={(e) => updateCartItem(item.productId, { notes: e.target.value.trim() })}
              placeholder="Size, colours, material, wording…"
              className="field mt-1 py-2"
            />
          </div>
        </div>
      </div>
    </li>
  );
}

function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return session;
}

function Checkout({ items, session }: { items: CartItem[]; session: Session }) {
  const router = useRouter();
  const [address, setAddress] = useState<string | null>(null);
  const [me, setMe] = useState<{ name: string; phone: string }>({ name: "", phone: "" });
  const [neededBy, setNeededBy] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSupabase()
      .from("customers")
      .select("full_name, phone")
      .eq("auth_user_id", session.user.id)
      .maybeSingle()
      .then(({ data }) => { if (data) setMe({ name: data.full_name ?? "", phone: data.phone ?? "" }); });
  }, [session.user.id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!address) return setError("Choose a delivery address, or add one, before sending your request.");
    setBusy(true);
    setError(null);
    const itemNotes = items.filter((i) => i.notes).map((i) => `• ${i.name}: ${i.notes}`);
    const customerNotes = [
      neededBy && `Needed by: ${neededBy}`,
      itemNotes.length ? `Item details:\n${itemNotes.join("\n")}` : "",
      notes.trim() && `Notes: ${notes.trim()}`,
    ].filter(Boolean).join("\n\n").slice(0, 4000);

    const { data, error: rpcError } = await getSupabase().rpc("create_customer_order", {
      requested_delivery_address: address,
      customer_notes: customerNotes || "Quote request from the website",
      items: items.map((i) => ({ product_name: i.name, quantity: i.quantity })),
    });
    if (rpcError) {
      setBusy(false);
      setError(
        rpcError.message.includes("Customer profile not found")
          ? "This is a staff account. Sign in with a customer account to request a quote."
          : "We couldn't send your request. Please try again, or call us if it keeps failing.",
      );
      return;
    }
    clearCart();
    router.push(`/account/orders/${encodeURIComponent(String(data))}`);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <p className="label">Delivery address</p>
        <AddressPicker key={me.name + me.phone} onChange={setAddress} defaultName={me.name} defaultPhone={me.phone} />
      </div>
      <div>
        <label htmlFor="needed-by" className="label">Needed by <span className="font-normal text-muted">(optional)</span></label>
        <input id="needed-by" type="date" value={neededBy} onChange={(e) => setNeededBy(e.target.value)} className="field" />
      </div>
      <div>
        <label htmlFor="order-notes" className="label">Anything else? <span className="font-normal text-muted">(optional)</span></label>
        <textarea id="order-notes" rows={3} maxLength={1500} value={notes} onChange={(e) => setNotes(e.target.value)} className="field" placeholder="Budget, artwork status, questions…" />
      </div>
      {error && <p role="alert" className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? "Sending…" : "Send quote request"}</button>
      <p className="text-center text-xs text-muted">By sending a request you agree to our <Link href="/terms" className="font-semibold text-plum underline">Terms</Link> and <Link href="/privacy" className="font-semibold text-plum underline">Privacy Policy</Link>. No payment is taken now.</p>
      <p className="text-xs leading-relaxed text-muted">No payment now. An agent will confirm specifications and send your price in your order chat.</p>
    </form>
  );
}

export function CartView() {
  const items = useCart();
  const session = useSession();

  if (items.length === 0) {
    return (
      <div className="card mx-auto max-w-lg p-10 text-center">
        <h1 className="text-2xl font-bold">Your enquiry list is empty</h1>
        <p className="mt-2 text-muted">Add the products you need, then send one request for all of them.</p>
        <Link href="/categories" className="btn-primary mt-6">Browse products <ArrowRightIcon /></Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <section aria-labelledby="cart-heading">
        <h1 id="cart-heading" className="text-3xl font-extrabold tracking-tight">Enquiry list</h1>
        <p className="mt-1 text-muted">{items.length} item{items.length === 1 ? "" : "s"} · quantities and details can be changed here.</p>
        <ul className="mt-4 divide-y divide-line">
          {items.map((i) => <CartLine key={i.productId} item={i} />)}
        </ul>
      </section>

      <aside className="card h-fit p-6 lg:sticky lg:top-36">
        <h2 className="text-lg font-bold">Request your quote</h2>
        {session === undefined ? (
          <div className="mt-4 h-40 animate-pulse rounded-xl bg-line/60" />
        ) : session ? (
          <div className="mt-4"><Checkout items={items} session={session} /></div>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-muted">Sign in so we can send your price and order updates. Your cart is saved.</p>
            <Link href="/account/login?returnTo=/cart" className="btn-primary w-full">Sign in to continue</Link>
            <Link href="/account/register" className="btn-secondary w-full">Create an account</Link>
          </div>
        )}
      </aside>
    </div>
  );
}
