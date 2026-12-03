"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { deleteCategory, deleteCloudinaryAsset, deleteProduct, listCategoriesAdmin, listProductsAdmin, saveCategory } from "@/lib/portal/api";
import { money } from "@/lib/portal/format";
import type { AdminCategory, AdminProduct } from "@/lib/portal/types";
import { RequireAuth } from "@/components/portal/auth-provider";
import { Alert, EmptyState, SkeletonRows } from "@/components/portal/ui";
import { ProductEditor } from "./product-editor";

const LANES = { instant: "Fixed price", estimate: "Estimate", bespoke: "Bespoke" } as const;
const PAGE = 40;

function CategoryEditor({ categories, counts, onChanged, onNotice }: { categories: AdminCategory[]; counts: Record<string, number>; onChanged: () => void; onNotice: (n: { tone: "error" | "success"; text: string }) => void }) {
  const [editing, setEditing] = useState<AdminCategory | "new" | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sort, setSort] = useState("0");
  const [busy, setBusy] = useState(false);

  function open(c: AdminCategory | "new") {
    setEditing(c);
    setName(c === "new" ? "" : c.name);
    setDescription(c === "new" ? "" : c.description ?? "");
    setSort(c === "new" ? String((categories.at(-1)?.sort_order ?? 0) + 1) : String(c.sort_order));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return onNotice({ tone: "error", text: "Give the category a name." });
    setBusy(true);
    try {
      await saveCategory({ id: editing && editing !== "new" ? editing.id : undefined, name, sort_order: Number(sort) || 0, description });
      onNotice({ tone: "success", text: "Category saved." });
      setEditing(null);
      onChanged();
    } catch (err) {
      onNotice({ tone: "error", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function remove(c: AdminCategory) {
    if (!confirm(`Delete “${c.name}”? It must have no products left in it.`)) return;
    try {
      await deleteCategory(c.id);
      onNotice({ tone: "success", text: "Category deleted." });
      onChanged();
    } catch {
      onNotice({ tone: "error", text: "Couldn't delete it — move or delete its products first." });
    }
  }

  return (
    <div>
      <button type="button" onClick={() => open("new")} className="btn-primary">Add a category</button>
      {editing && (
        <form onSubmit={submit} className="card mt-5 grid gap-4 p-5 sm:grid-cols-[1fr_8rem]" noValidate>
          <div>
            <label htmlFor="c-name" className="label">Name</label>
            <input id="c-name" value={name} onChange={(e) => setName(e.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="c-sort" className="label">Sort order</label>
            <input id="c-sort" type="number" value={sort} onChange={(e) => setSort(e.target.value)} className="field" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="c-desc" className="label">Short description <span className="font-normal text-muted">(shown on the category page)</span></label>
            <textarea id="c-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="field" />
          </div>
          <div className="flex gap-3 sm:col-span-2">
            <button type="submit" disabled={busy} className="btn-primary">{busy ? "Saving…" : "Save category"}</button>
            <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      )}
      <ul className="mt-5 divide-y divide-line rounded-[var(--radius-card)] border border-line bg-surface">
        {categories.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="font-semibold">{c.name}</p>
              <p className="text-xs text-muted">{counts[c.id] ?? 0} {(counts[c.id] ?? 0) === 1 ? "product" : "products"} · Order {c.sort_order}{c.description ? ` · ${c.description}` : ""}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => open(c)} className="btn-secondary px-4 py-2">Edit</button>
              <button type="button" onClick={() => remove(c)} className="btn-secondary px-4 py-2 text-danger">Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CatalogueManager() {
  const [categories, setCategories] = useState<AdminCategory[] | null>(null);
  const [products, setProducts] = useState<AdminProduct[] | null>(null);
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [tab, setTab] = useState<"products" | "categories">("products");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [editor, setEditor] = useState<AdminProduct | "new" | null>(null);

  const [reload, setReload] = useState(0);
  const load = useCallback(() => setReload((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    Promise.all([listCategoriesAdmin(), listProductsAdmin()])
      .then(([c, p]) => { if (active) { setCategories(c); setProducts(p); } })
      .catch((e) => { if (active) setNotice({ tone: "error", text: (e as Error).message || "We couldn't load the catalogue." }); });
    return () => { active = false; };
  }, [reload]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (products ?? []).filter((p) => (!categoryFilter || p.category_id === categoryFilter) && (!q || p.name.toLowerCase().includes(q)));
  }, [products, query, categoryFilter]);

  async function remove(p: AdminProduct) {
    if (!confirm(`Delete “${p.name}”? This can't be undone.`)) return;
    try {
      await deleteProduct(p.id);
      void deleteCloudinaryAsset(p.image_public_id);
      setNotice({ tone: "success", text: "Product deleted." });
      load();
    } catch (e) {
      setNotice({ tone: "error", text: (e as Error).message || "Couldn't delete the product." });
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Catalogue</h1>
          <p className="mt-1 text-sm text-muted">Changes appear in the store within moments.</p>
        </div>
        <div className="flex gap-1 rounded-lg bg-surface p-1 shadow-[var(--shadow-card)]">
          {(["products", "categories"] as const).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t} className={`rounded-md px-4 py-2 text-sm font-semibold capitalize ${tab === t ? "bg-plum text-white" : "text-muted hover:text-ink"}`}>{t}</button>
          ))}
        </div>
      </div>

      {notice && <div className="mt-5"><Alert tone={notice.tone}>{notice.text}</Alert></div>}

      <div className="mt-6">
        {!categories || !products ? (
          <SkeletonRows rows={5} height="h-16" />
        ) : tab === "categories" ? (
          <CategoryEditor
            categories={categories}
            counts={products.reduce<Record<string, number>>((acc, p) => { acc[p.category_id] = (acc[p.category_id] ?? 0) + 1; return acc; }, {})}
            onChanged={load}
            onNotice={setNotice}
          />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="cat-search" className="sr-only">Search products</label>
              <input id="cat-search" type="search" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }} placeholder="Search products" className="field max-w-xs" />
              <label htmlFor="cat-filter" className="sr-only">Filter by category</label>
              <select id="cat-filter" value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setLimit(PAGE); }} className="field max-w-xs">
                <option value="">All categories</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <button type="button" onClick={() => setEditor("new")} className="btn-primary ml-auto">Add a product</button>
            </div>
            <p className="mt-3 text-sm text-muted">{filtered.length} of {products.length} products</p>

            {filtered.length === 0 ? (
              <div className="mt-4"><EmptyState title="No products match" /></div>
            ) : (
              <ul className="mt-3 divide-y divide-line rounded-[var(--radius-card)] border border-line bg-surface">
                {filtered.slice(0, limit).map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-4 px-4 py-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.image_url ? <img src={p.image_url.replace("/upload/", "/upload/w_96,h_96,c_fill,q_auto,f_auto/")} alt="" className="size-14 rounded-lg object-cover" /> : <div className="size-14 rounded-lg bg-page" />}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{p.name} {!p.is_active && <span className="ml-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">Hidden</span>} {p.is_featured && <span className="ml-1 rounded-full bg-plum-soft px-2 py-0.5 text-xs font-semibold text-plum">Featured</span>}</p>
                      <p className="truncate text-xs text-muted">{p.product_categories?.name} · {LANES[p.lane]} · {p.price_from != null ? `From ${money(p.price_from)}` : "Price on quote"}{p.specs.length === 0 ? " · no specs yet" : ""}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setEditor(p)} className="btn-secondary px-4 py-2">Edit</button>
                      <button type="button" onClick={() => remove(p)} className="btn-secondary px-4 py-2 text-danger">Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {filtered.length > limit && <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="btn-secondary mt-4 w-full">Show more</button>}
          </>
        )}
      </div>

      {editor && categories && (
        <ProductEditor
          key={editor === "new" ? "new" : editor.id}
          product={editor === "new" ? null : editor}
          categories={categories}
          onClose={() => setEditor(null)}
          onSaved={() => { setEditor(null); setNotice({ tone: "success", text: "Product saved." }); load(); }}
        />
      )}
    </div>
  );
}

export default function CataloguePage() {
  return (
    <RequireAuth allow="super_admin" loginPath="/admin/login" fallback={<SkeletonRows rows={4} />}>
      <CatalogueManager />
    </RequireAuth>
  );
}
