import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCategories, searchProducts } from "@/lib/catalogue";
import { ProductGrid } from "@/components/product-card";
import { GridSkeleton } from "@/components/skeletons";
import { SearchIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };

async function Results({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").slice(0, 100).trim();

  if (!q) {
    const categories = await getCategories();
    return (
      <>
        <SearchForm defaultValue="" />
        <p className="mt-8 text-sm font-semibold">Popular categories</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {categories.slice(0, 10).map((c) => (
            <li key={c.id}><Link href={`/category/${c.slug}`} className="block rounded-full border border-line bg-surface px-4 py-2 text-sm hover:border-ink">{c.name}</Link></li>
          ))}
        </ul>
      </>
    );
  }

  const results = await searchProducts(q);
  return (
    <>
      <SearchForm defaultValue={q} />
      <h1 className="mt-8 text-2xl font-bold tracking-tight">
        {results.length ? `${results.length} result${results.length === 1 ? "" : "s"} for “${q}”` : `No results for “${q}”`}
      </h1>
      {results.length ? (
        <div className="mt-6"><ProductGrid products={results} priorityCount={4} /></div>
      ) : (
        <div className="mt-4 max-w-xl text-muted">
          <p>Try a simpler word like “cards”, “banner” or “shirt”, or browse all categories.</p>
          <p className="mt-3">Can’t find it? We take custom jobs too — <Link href="/contact" className="font-semibold text-plum underline">tell us what you need</Link>.</p>
          <Link href="/categories" className="btn-secondary mt-5">Browse categories</Link>
        </div>
      )}
    </>
  );
}

function SearchForm({ defaultValue }: { defaultValue: string }) {
  return (
    <form action="/search" role="search" className="flex max-w-2xl items-center rounded-full border border-line bg-surface pl-5 focus-within:border-plum">
      <label htmlFor="search-page-q" className="sr-only">Search products</label>
      <SearchIcon className="size-5 text-muted" />
      <input id="search-page-q" name="q" type="search" defaultValue={defaultValue} placeholder="Search products" className="w-full bg-transparent px-3 py-3.5 outline-none" autoFocus={!defaultValue} />
      <button type="submit" className="btn-primary m-1">Search</button>
    </form>
  );
}

export default function SearchPage(props: PageProps<"/search">) {
  return (
    <div className="container-page py-8">
      <Suspense fallback={<GridSkeleton />}>
        <Results searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
