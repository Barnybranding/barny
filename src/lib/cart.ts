"use client";
import { useSyncExternalStore } from "react";

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  categoryName: string;
  quantity: number;
  notes: string;
};

const KEY = "barny-cart-v2";
const EVENT = "barny-cart-change";
const EMPTY: CartItem[] = [];
let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY;

function read(): CartItem[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cachedRaw) return cachedItems;
  cachedRaw = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    cachedItems = Array.isArray(parsed) ? parsed : EMPTY;
  } catch {
    cachedItems = EMPTY;
  }
  return cachedItems;
}

function write(items: CartItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* storage unavailable: cart lives for this page only */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useCart() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function addToCart(item: CartItem) {
  const items = read();
  const existing = items.find((i) => i.productId === item.productId);
  if (existing) {
    write(items.map((i) =>
      i.productId === item.productId
        ? { ...i, quantity: i.quantity + item.quantity, notes: [i.notes, item.notes].filter(Boolean).join("\n") }
        : i,
    ));
  } else {
    write([...items, item]);
  }
}

export function updateCartItem(productId: string, changes: Partial<Pick<CartItem, "quantity" | "notes">>) {
  write(read().map((i) => (i.productId === productId ? { ...i, ...changes } : i)));
}

export function removeFromCart(productId: string) {
  write(read().filter((i) => i.productId !== productId));
}

export function clearCart() {
  write([]);
}

export const MAX_QUANTITY = 100000;

export function clampQuantity(value: number, min = 1) {
  if (!Number.isFinite(value)) return min;
  return Math.min(MAX_QUANTITY, Math.max(min, Math.round(value)));
}
