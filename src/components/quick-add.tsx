"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { addToCart, clampQuantity } from "@/lib/cart";
import { CartIcon, CheckIcon } from "./icons";

type Props = {
  product: { id: string; slug: string; name: string; image: string | null; categoryName: string; minQuantity: number | null };
};

// A small "add to enquiry list" control on a product card. Opens a compact
// window to set the quantity, adds it, and leaves the shopper where they are.
export function QuickAdd({ product }: Props) {
  const min = product.minQuantity ?? 1;
  const start = Math.max(min, 50);
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const [text, setText] = useState(String(start));
  const panel = useRef<HTMLFormElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); } };
    const onClick = (e: MouseEvent) => { if (!panel.current?.contains(e.target as Node) && !trigger.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, [open]);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 3000);
    return () => clearTimeout(t);
  }, [added]);

  const quantity = clampQuantity(Number(text), min);
  const step = (delta: number) => setText(String(clampQuantity(quantity + delta, min)));

  function add(e: React.FormEvent) {
    e.preventDefault();
    addToCart({ productId: product.id, slug: product.slug, name: product.name, image: product.image, categoryName: product.categoryName, quantity, notes: "" });
    setOpen(false);
    setAdded(true);
    setText(String(start));
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => { setAdded(false); setOpen((v) => !v); }}
        aria-label={`Add ${product.name} to enquiry list`}
        aria-expanded={open}
        className="absolute right-2 top-2 z-10 grid size-9 place-items-center rounded-full bg-surface text-plum shadow-[0_2px_10px_rgb(29_27_34/0.2)] transition hover:bg-plum hover:text-white"
      >
        <CartIcon className="size-[18px]" />
      </button>

      {open && (
        <form
          ref={panel}
          onSubmit={add}
          role="dialog"
          aria-label={`Quantity for ${product.name}`}
          className="absolute inset-x-0 bottom-0 z-20 space-y-2 rounded-t-xl border-t border-line bg-surface p-3 shadow-[0_-8px_24px_rgb(29_27_34/0.15)]"
        >
          <p className="truncate text-xs font-semibold">{product.name}</p>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => step(-(quantity >= 500 ? 100 : quantity >= 100 ? 50 : 10))} aria-label="Decrease quantity" className="grid size-8 shrink-0 place-items-center rounded-full border border-line text-lg leading-none hover:border-ink">−</button>
            <input
              type="number"
              inputMode="numeric"
              min={min}
              max={100000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onBlur={() => setText(String(quantity))}
              aria-label="Quantity"
              autoFocus
              className="field h-8 min-w-0 flex-1 px-2 py-0 text-center text-sm"
            />
            <button type="button" onClick={() => step(quantity >= 500 ? 100 : quantity >= 100 ? 50 : 10)} aria-label="Increase quantity" className="grid size-8 shrink-0 place-items-center rounded-full border border-line text-lg leading-none hover:border-ink">+</button>
          </div>
          {product.minQuantity ? <p className="text-[11px] text-muted">Minimum {product.minQuantity.toLocaleString("en-NG")}</p> : null}
          <button type="submit" className="btn-primary w-full gap-1.5 px-3 py-2 text-sm"><CartIcon className="size-4" /> Add to enquiry list</button>
        </form>
      )}

      {added && (
        <p role="status" className="absolute inset-x-2 bottom-2 z-20 flex items-center justify-between gap-2 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-white shadow-lg">
          <span className="flex items-center gap-1.5"><CheckIcon className="size-4 text-green-400" /> Added</span>
          <Link href="/cart" className="underline">View cart</Link>
        </p>
      )}
    </>
  );
}
