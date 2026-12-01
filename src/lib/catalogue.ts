import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./site";

export type Spec = { label: string; value: string };

export type Category = {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  description: string | null;
  coverImage: string | null;
  productCount: number;
};

export type Product = {
  id: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string | null;
  image: string | null;
  gallery: string[];
  specs: Spec[];
  priceFrom: number | null;
  minQuantity: number | null;
  turnaroundMinDays: number | null;
  turnaroundMaxDays: number | null;
  lane: "instant" | "estimate" | "bespoke";
  isFeatured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
};

type Catalogue = { categories: Category[]; products: Product[] };

const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function loadCatalogue(): Promise<Catalogue> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogue");

  const [cats, prods] = await Promise.all([
    db.from("product_categories").select("id, name, slug, sort_order, description, image_url").order("sort_order"),
    db
      .from("products")
      .select(
        "id, category_id, name, slug, description, short_description, image_url, gallery, specs, price_from, min_quantity, turnaround_min_days, turnaround_max_days, lane, is_featured, seo_title, seo_description, sort_order",
      )
      .eq("is_active", true)
      .order("sort_order"),
  ]);
  if (cats.error) throw cats.error;
  if (prods.error) throw prods.error;

  const catById = new Map(cats.data.map((c) => [c.id, c]));
  const products: Product[] = [];
  for (const p of prods.data) {
    const c = catById.get(p.category_id);
    if (!c) continue;
    products.push({
      id: p.id,
      categoryId: c.id,
      categoryName: c.name,
      categorySlug: c.slug,
      name: p.name,
      slug: p.slug,
      description: p.description ?? "",
      shortDescription: p.short_description,
      image: p.image_url,
      gallery: Array.isArray(p.gallery) ? p.gallery.filter((g: unknown): g is string => typeof g === "string") : [],
      specs: Array.isArray(p.specs)
        ? p.specs.filter((s: Spec) => s && typeof s.label === "string" && typeof s.value === "string")
        : [],
      priceFrom: p.price_from == null ? null : Number(p.price_from),
      minQuantity: p.min_quantity,
      turnaroundMinDays: p.turnaround_min_days,
      turnaroundMaxDays: p.turnaround_max_days,
      lane: p.lane,
      isFeatured: p.is_featured,
      seoTitle: p.seo_title,
      seoDescription: p.seo_description,
    });
  }

  const categories: Category[] = cats.data.map((c) => {
    const items = products.filter((p) => p.categoryId === c.id);
    return {
      id: c.id,
      name: c.name,
      slug: c.slug,
      sortOrder: c.sort_order,
      description: c.description,
      coverImage: c.image_url ?? items.find((p) => p.image)?.image ?? null,
      productCount: items.length,
    };
  });

  return { categories: categories.filter((c) => c.productCount > 0), products };
}

export async function getCategories() {
  return (await loadCatalogue()).categories;
}

export async function getCategory(slug: string) {
  return (await loadCatalogue()).categories.find((c) => c.slug === slug) ?? null;
}

export async function getProductsInCategory(categoryId: string) {
  return (await loadCatalogue()).products.filter((p) => p.categoryId === categoryId);
}

export async function getAllProducts() {
  return (await loadCatalogue()).products;
}

export async function getProduct(slug: string) {
  return (await loadCatalogue()).products.find((p) => p.slug === slug) ?? null;
}

export async function getRelatedProducts(product: Product, limit = 4) {
  return (await getProductsInCategory(product.categoryId)).filter((p) => p.id !== product.id).slice(0, limit);
}

// Featured products first; otherwise the first product of each category,
// so the homepage always shows a spread across the range.
export async function getFeaturedProducts(limit = 8) {
  const { categories, products } = await loadCatalogue();
  const featured = products.filter((p) => p.isFeatured);
  if (featured.length >= limit) return featured.slice(0, limit);
  const picks = [...featured];
  for (const c of categories) {
    const first = products.find((p) => p.categoryId === c.id && !picks.includes(p));
    if (first) picks.push(first);
    if (picks.length >= limit) break;
  }
  return picks;
}

// One rail per category for the homepage: the first few products of each.
export async function getCategoryRails(perRail = 10) {
  const { categories, products } = await loadCatalogue();
  return categories.map((category) => ({
    category,
    products: products.filter((p) => p.categoryId === category.id).slice(0, perRail),
  }));
}

const SYNONYMS: Record<string, string[]> = {
  tee: ["t-shirt", "shirt"],
  tshirt: ["t-shirt"],
  shirt: ["t-shirt", "polo"],
  tag: ["id card", "badge"],
  id: ["id card", "badge"],
  sign: ["signage", "signboard"],
  banner: ["banner", "roll-up"],
  flyer: ["flyer", "leaflet"],
  card: ["card"],
  cap: ["cap", "hat"],
  mug: ["mug", "cup"],
};

export async function searchProducts(rawQuery: string) {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [];
  const words = query.split(/\s+/).filter(Boolean);
  const products = await getAllProducts();

  const scored = products
    .map((p) => {
      const name = p.name.toLowerCase();
      const haystack = `${name} ${p.categoryName.toLowerCase()} ${p.description.toLowerCase()}`;
      let score = 0;
      for (const w of words) {
        const variants = [w, ...(SYNONYMS[w] ?? [])];
        if (variants.some((v) => name.includes(v))) score += 3;
        else if (variants.some((v) => haystack.includes(v))) score += 1;
        else return { p, score: 0 };
      }
      if (name.startsWith(query)) score += 2;
      return { p, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((r) => r.p);
}

export function turnaroundLabel(p: Pick<Product, "turnaroundMinDays" | "turnaroundMaxDays">) {
  const { turnaroundMinDays: min, turnaroundMaxDays: max } = p;
  if (min == null && max == null) return null;
  if (min != null && max != null && min !== max) return `${min}–${max} working days`;
  const d = (max ?? min) as number;
  return `${d} working day${d === 1 ? "" : "s"}`;
}

export function priceLabel(p: Pick<Product, "priceFrom" | "lane">) {
  if (p.lane === "bespoke") return "Price on consultation";
  if (p.priceFrom == null) return "Price on quote";
  return `From ${new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(p.priceFrom)}`;
}
