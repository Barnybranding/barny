import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="container-page py-20 text-center">
          <p className="eyebrow">Page not found</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">We couldn’t find that page.</h1>
          <p className="mx-auto mt-3 max-w-md text-muted">It may have moved, or the link may be out of date. Try searching, or start from a category.</p>
          <form action="/search" role="search" className="mx-auto mt-8 flex max-w-md">
            <label htmlFor="nf-q" className="sr-only">Search products</label>
            <input id="nf-q" name="q" type="search" placeholder="Search products" className="field rounded-r-none" />
            <button type="submit" className="btn-primary rounded-l-none">Search</button>
          </form>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/" className="btn-secondary">Home</Link>
            <Link href="/categories" className="btn-secondary">All categories</Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
