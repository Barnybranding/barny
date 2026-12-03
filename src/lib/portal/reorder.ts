"use client";
import { addToCart, clampQuantity } from "@/lib/cart";
import { getSupabase } from "@/lib/supabase-browser";

export type ReorderResult = { added: number; missing: string[] };

// Puts a past order's items back into the quote cart. Products are matched by
// name against today's catalogue; anything no longer sold is reported instead.
// Prices are not copied: every new request is quoted afresh.
export async function reorder(items: { product_name: string; quantity: number }[]): Promise<ReorderResult> {
  const names = [...new Set(items.map((i) => i.product_name))];
  const { data, error } = await getSupabase()
    .from("products")
    .select("id, slug, name, image_url, min_quantity, product_categories(name)")
    .in("name", names)
    .eq("is_active", true);
  if (error) throw error;

  const byName = new Map((data ?? []).map((p) => [p.name, p]));
  const missing: string[] = [];
  let added = 0;
  for (const item of items) {
    const p = byName.get(item.product_name);
    if (!p) { missing.push(item.product_name); continue; }
    const category = Array.isArray(p.product_categories) ? p.product_categories[0] : p.product_categories;
    addToCart({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      image: p.image_url,
      categoryName: (category as { name: string } | null)?.name ?? "",
      quantity: clampQuantity(item.quantity, p.min_quantity ?? 1),
      notes: "",
    });
    added += 1;
  }
  return { added, missing };
}
