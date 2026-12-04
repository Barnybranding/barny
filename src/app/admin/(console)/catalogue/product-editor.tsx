"use client";
import { useEffect, useRef, useState } from "react";
import { deleteCloudinaryAsset, saveProduct, uploadToCloudinary } from "@/lib/portal/api";
import type { AdminCategory, AdminProduct, Spec } from "@/lib/portal/types";
import { Alert } from "@/components/portal/ui";

// Cloudinary delivery URLs encode the public id; recover it so replaced
// gallery images can be cleaned up too.
function publicIdFromUrl(url: string) {
  const m = url.match(/\/upload\/(?:[^/]+\/)*?(?:v\d+\/)?(barny\/.+?)\.[a-z0-9]+$/i);
  return m ? m[1] : null;
}

type Draft = {
  name: string; category_id: string; short_description: string; description: string; lane: AdminProduct["lane"];
  price_from: string; min_quantity: string; turnaround_min_days: string; turnaround_max_days: string;
  is_featured: boolean; is_active: boolean; sort_order: string; seo_title: string; seo_description: string;
  specs: Spec[]; gallery: string[]; image_url: string | null; image_public_id: string | null;
};

const num = (v: string) => (v.trim() === "" || Number.isNaN(Number(v)) ? null : Number(v));

function toDraft(p: AdminProduct | null, categories: AdminCategory[]): Draft {
  return {
    name: p?.name ?? "", category_id: p?.category_id ?? categories[0]?.id ?? "", short_description: p?.short_description ?? "",
    description: p?.description ?? "", lane: p?.lane ?? "estimate", price_from: p?.price_from == null ? "" : String(p.price_from),
    min_quantity: p?.min_quantity == null ? "" : String(p.min_quantity),
    turnaround_min_days: p?.turnaround_min_days == null ? "" : String(p.turnaround_min_days),
    turnaround_max_days: p?.turnaround_max_days == null ? "" : String(p.turnaround_max_days),
    is_featured: p?.is_featured ?? false, is_active: p?.is_active ?? true, sort_order: String(p?.sort_order ?? 0),
    seo_title: p?.seo_title ?? "", seo_description: p?.seo_description ?? "", specs: p?.specs?.length ? p.specs : [],
    gallery: p?.gallery ?? [], image_url: p?.image_url ?? null, image_public_id: p?.image_public_id ?? null,
  };
}

export function ProductEditor({ product, categories, onClose, onSaved }: {
  product: AdminProduct | null; categories: AdminCategory[]; onClose: () => void; onSaved: () => void;
}) {
  const [d, setD] = useState<Draft>(() => toDraft(product, categories));
  const [mainFile, setMainFile] = useState<File | null>(null);
  const [mainPreview, setMainPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Every image the product had when the editor opened; any that are no longer
  // used when it is saved get cleaned up from Cloudinary.
  const initialIds = useRef([product?.image_public_id ?? null, ...(product?.gallery ?? []).map(publicIdFromUrl)].filter((x): x is string => !!x));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setD((x) => ({ ...x, [key]: value }));
  const text = (key: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(key, e.target.value as never);

  async function addGallery(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    setError(null);
    try {
      const urls: string[] = [];
      for (const f of Array.from(files)) urls.push((await uploadToCloudinary(f, "barny/products")).url);
      set("gallery", [...d.gallery, ...urls]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  const pickMain = (f: File | null) => {
    setMainFile(f);
    setMainPreview(f ? URL.createObjectURL(f) : null);
  };
  function removeMain() {
    pickMain(null);
    setD((x) => ({ ...x, image_url: null, image_public_id: null }));
  }
  // Promote a gallery photo; the old main photo takes its place in the gallery.
  function makeMain(url: string) {
    setD((x) => {
      const old = x.image_url;
      return {
        ...x,
        image_url: url,
        image_public_id: publicIdFromUrl(url),
        gallery: x.gallery.map((u) => (u === url ? old : u)).filter((u): u is string => !!u),
      };
    });
    pickMain(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (d.name.trim().length < 2) return setError("Give the product a name.");
    if (!d.category_id) return setError("Choose a category.");
    const min = num(d.turnaround_min_days), max = num(d.turnaround_max_days);
    if (min != null && max != null && max < min) return setError("Maximum turnaround can't be shorter than the minimum.");
    setBusy(true);
    setError(null);
    try {
      let image_url = d.image_url, image_public_id = d.image_public_id;
      if (mainFile) {
        const up = await uploadToCloudinary(mainFile, "barny/products");
        image_url = up.url;
        image_public_id = up.publicId;
      }
      await saveProduct({
        id: product?.id,
        name: d.name, category_id: d.category_id, short_description: d.short_description, description: d.description,
        lane: d.lane, price_from: num(d.price_from), min_quantity: num(d.min_quantity), turnaround_min_days: min, turnaround_max_days: max,
        is_featured: d.is_featured, is_active: d.is_active, sort_order: Number(d.sort_order) || 0,
        seo_title: d.seo_title, seo_description: d.seo_description, specs: d.specs, gallery: d.gallery, image_url, image_public_id,
      });
      const kept = new Set([image_public_id, ...d.gallery.map(publicIdFromUrl)]);
      for (const id of initialIds.current) if (!kept.has(id)) void deleteCloudinaryAsset(id);
      onSaved();
    } catch (err) {
      setError((err as Error).message || "Could not save the product.");
      setBusy(false);
    }
  }

  const shownImage = mainPreview ?? d.image_url;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/50" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="editor-title" className="flex h-full w-full max-w-2xl flex-col bg-surface shadow-2xl" noValidate>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 id="editor-title" className="text-lg font-bold">{product ? `Edit ${product.name}` : "Add a product"}</h2>
          <button type="button" onClick={onClose} className="rounded-full px-3 py-1 text-sm font-semibold text-muted hover:bg-page" aria-label="Close">✕</button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {error && <Alert>{error}</Alert>}

          <section className="space-y-4">
            <div>
              <label htmlFor="pe-name" className="label">Name</label>
              <input id="pe-name" value={d.name} onChange={text("name")} className="field" required />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="pe-cat" className="label">Category</label>
                <select id="pe-cat" value={d.category_id} onChange={text("category_id")} className="field">
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="pe-lane" className="label">How it&apos;s sold</label>
                <select id="pe-lane" value={d.lane} onChange={text("lane")} className="field">
                  <option value="instant">Fixed price — order straight away</option>
                  <option value="estimate">Estimate — agent confirms the price</option>
                  <option value="bespoke">Bespoke — price on consultation</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="pe-short" className="label">One-line summary</label>
              <input id="pe-short" value={d.short_description} onChange={text("short_description")} maxLength={160} className="field" placeholder="Shown under the product name" />
            </div>
            <div>
              <label htmlFor="pe-desc" className="label">Description</label>
              <textarea id="pe-desc" rows={4} value={d.description} onChange={text("description")} className="field" />
            </div>
          </section>

          <section>
            <p className="label">Main photo</p>
            <div className="flex items-center gap-4">
              <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-page">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {shownImage && <img src={shownImage} alt="" className="size-full object-cover" />}
              </div>
              <div>
                <div className="flex flex-wrap gap-2">
                  <label className="btn-secondary cursor-pointer px-4 py-2 text-sm">
                    {shownImage ? "Replace photo" : "Choose photo"}
                    <input type="file" accept="image/*" aria-label="Choose main photo" className="sr-only" onChange={(e) => { pickMain(e.target.files?.[0] ?? null); e.target.value = ""; }} />
                  </label>
                  {shownImage && <button type="button" onClick={removeMain} className="btn-secondary px-4 py-2 text-sm text-danger">Remove</button>}
                </div>
                <p className="mt-2 text-xs text-muted">Use a sharp photo at least 1200px wide. It&apos;s resized automatically for each screen. To use one of the extra photos as the main photo, press &quot;Make main&quot; on it below.</p>
              </div>
            </div>
          </section>

          <section>
            <p className="label">More photos <span className="font-normal text-muted">(close-ups, finished jobs, sizes)</span></p>
            <ul className="flex flex-wrap gap-3">
              {d.gallery.map((url) => (
                <li key={url} className="relative w-24">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="size-24 rounded-lg object-cover" />
                  <button type="button" onClick={() => makeMain(url)} className="mt-1.5 w-full rounded-lg border border-line px-2 py-1 text-xs font-semibold hover:border-plum hover:text-plum">Make main</button>
                  <button type="button" onClick={() => set("gallery", d.gallery.filter((u) => u !== url))} aria-label="Remove photo" className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-ink text-xs text-white">✕</button>
                </li>
              ))}
            </ul>
            <label className="btn-secondary mt-3 inline-flex cursor-pointer px-4 py-2 text-sm">
              {uploading ? "Uploading…" : "Add photos"}
              <input type="file" accept="image/*" multiple aria-label="Add more photos" disabled={uploading} className="sr-only" onChange={(e) => { void addGallery(e.target.files); e.target.value = ""; }} />
            </label>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pe-price" className="label">Price from (₦)</label>
              <input id="pe-price" type="number" min={0} step="0.01" value={d.price_from} onChange={text("price_from")} className="field" placeholder="Leave blank to show “Price on quote”" />
            </div>
            <div>
              <label htmlFor="pe-min" className="label">Minimum order</label>
              <input id="pe-min" type="number" min={1} value={d.min_quantity} onChange={text("min_quantity")} className="field" />
            </div>
            <div>
              <label htmlFor="pe-tmin" className="label">Turnaround, fastest (working days)</label>
              <input id="pe-tmin" type="number" min={0} value={d.turnaround_min_days} onChange={text("turnaround_min_days")} className="field" />
            </div>
            <div>
              <label htmlFor="pe-tmax" className="label">Turnaround, slowest (working days)</label>
              <input id="pe-tmax" type="number" min={0} value={d.turnaround_max_days} onChange={text("turnaround_max_days")} className="field" />
            </div>
          </section>

          <section>
            <p className="label">Specifications</p>
            <ul className="space-y-2">
              {d.specs.map((s, i) => (
                <li key={i} className="grid grid-cols-[1fr_1.4fr_auto] gap-2">
                  <input aria-label="Spec name" value={s.label} onChange={(e) => set("specs", d.specs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className="field py-2" placeholder="e.g. Paper" />
                  <input aria-label="Spec value" value={s.value} onChange={(e) => set("specs", d.specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} className="field py-2" placeholder="e.g. 350gsm matte" />
                  <button type="button" onClick={() => set("specs", d.specs.filter((_, j) => j !== i))} aria-label="Remove specification" className="px-2 text-muted hover:text-danger">✕</button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => set("specs", [...d.specs, { label: "", value: "" }])} className="mt-2 text-sm font-semibold text-plum hover:underline">+ Add a specification</button>
          </section>

          <section className="space-y-4">
            <div>
              <label htmlFor="pe-seot" className="label">Search title <span className="font-normal text-muted">(optional)</span></label>
              <input id="pe-seot" value={d.seo_title} onChange={text("seo_title")} maxLength={70} className="field" />
            </div>
            <div>
              <label htmlFor="pe-seod" className="label">Search description <span className="font-normal text-muted">(optional)</span></label>
              <textarea id="pe-seod" rows={2} value={d.seo_description} onChange={text("seo_description")} maxLength={170} className="field" />
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={d.is_active} onChange={(e) => set("is_active", e.target.checked)} className="size-4" /> Visible in the store</label>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={d.is_featured} onChange={(e) => set("is_featured", e.target.checked)} className="size-4" /> Featured</label>
            <div>
              <label htmlFor="pe-sort" className="label">Sort order</label>
              <input id="pe-sort" type="number" value={d.sort_order} onChange={text("sort_order")} className="field py-2" />
            </div>
          </section>
        </div>

        <div className="flex justify-end gap-3 border-t border-line px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={busy || uploading} className="btn-primary">{busy ? "Saving…" : "Save product"}</button>
        </div>
      </form>
    </div>
  );
}
