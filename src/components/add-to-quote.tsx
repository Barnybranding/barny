"use client";
import Link from "next/link";
import { useState } from "react";
import { addToCart, clampQuantity } from "@/lib/cart";
import { CartIcon, CheckIcon } from "./icons";

type Props = {
  product: { id: string; slug: string; name: string; image: string | null; categoryName: string; minQuantity: number | null };
};

const PRESETS = [50, 100, 250, 500, 1000];

export function AddToQuote({ product }: Props) {
  const min = product.minQuantity ?? 1;
  const presets = PRESETS.filter((p) => p >= min);
  const [quantity, setQuantity] = useState<number>(Math.max(min, presets[0] ?? min));
  const [quantityText, setQuantityText] = useState(String(Math.max(min, presets[0] ?? min)));
  const [notes, setNotes] = useState("");
  const [added, setAdded] = useState(false);

  function commitQuantity(value: string) {
    const q = clampQuantity(Number(value), min);
    setQuantity(q);
    setQuantityText(String(q));
    return q;
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = commitQuantity(quantityText);
    addToCart({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image,
      categoryName: product.categoryName,
      quantity: q,
      notes: notes.trim(),
    });
    setAdded(true);
    setNotes("");
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-5">
      <div>
        <label htmlFor="qty" className="label">Quantity</label>
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              type="button"
              key={p}
              onClick={() => { setQuantity(p); setQuantityText(String(p)); }}
              className={`rounded-full border px-4 py-2 text-sm font-semibold ${quantity === p ? "border-plum bg-plum-soft text-plum" : "border-line bg-surface hover:border-ink"}`}
            >
              {p.toLocaleString("en-NG")}
            </button>
          ))}
          <input
            id="qty"
            type="number"
            inputMode="numeric"
            min={min}
            max={100000}
            value={quantityText}
            onChange={(e) => setQuantityText(e.target.value)}
            onBlur={(e) => commitQuantity(e.target.value)}
            className="field w-28 rounded-full py-2"
            aria-describedby="qty-hint"
          />
        </div>
        <p id="qty-hint" className="mt-1.5 text-xs text-muted">
          {product.minQuantity ? `Minimum order: ${product.minQuantity.toLocaleString("en-NG")}. ` : ""}Type any amount, or pick one.
        </p>
      </div>

      <div>
        <label htmlFor="notes" className="label">Details for this item <span className="font-normal text-muted">(optional)</span></label>
        <textarea
          id="notes"
          rows={3}
          maxLength={1000}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Size, colours, material, one or both sides, wording…"
          className="field"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary gap-2 px-8"><CartIcon className="size-5" /> Add to enquiry list</button>
        {added && (
          <p role="status" className="flex items-center gap-2 text-sm font-semibold text-success">
            <CheckIcon className="size-4" /> Added.{" "}
            <Link href="/cart" className="text-plum underline">View enquiry list</Link>
          </p>
        )}
      </div>
    </form>
  );
}
