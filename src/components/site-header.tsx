import Image from "next/image";
import Link from "next/link";
import { getCategories } from "@/lib/catalogue";
import { SITE } from "@/lib/site";
import { AccountLink, CartLink } from "./header-client";
import { PhoneIcon, SearchIcon } from "./icons";

export async function SiteHeader() {
  const categories = await getCategories();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-page/95 backdrop-blur">
      <div className="hidden bg-midnight text-[11px] uppercase tracking-[0.16em] text-white/70 md:block">
        <div className="container-page flex h-9 items-center justify-between">
          <span>Printing · Signage · Branded merchandise — delivered across Nigeria</span>
          <a href={SITE.phoneHref} className="flex items-center gap-2 font-semibold text-white hover:text-brand">
            <PhoneIcon className="size-3.5" /> {SITE.phone}
          </a>
        </div>
      </div>

      <div className="container-page flex h-16 items-center gap-4 md:h-20 md:gap-8">
        <Link href="/" className="shrink-0" aria-label={`${SITE.name} home`}>
          <Image src="/images/logo.jpg" alt={SITE.name} width={682} height={262} priority className="h-9 w-auto md:h-11" />
        </Link>

        <form action="/search" role="search" className="hidden flex-1 md:block">
          <label htmlFor="site-search" className="sr-only">Search products</label>
          <div className="flex w-full max-w-xl items-center border-b border-ink/25 pb-1 focus-within:border-plum">
            <SearchIcon className="size-4 text-muted" />
            <input
              id="site-search"
              name="q"
              type="search"
              placeholder="Search business cards, banners, ID cards…"
              className="w-full bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted/70"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1">
          <AccountLink />
          <CartLink />
        </div>
      </div>

      <nav aria-label="Categories" className="hidden border-t border-line md:block">
        <ul className="container-page flex h-11 items-center gap-8 overflow-hidden text-[12px] font-medium uppercase tracking-[0.12em] text-muted">
          <li className="whitespace-nowrap">
            <Link href="/categories" className="font-semibold text-ink hover:text-plum">All categories</Link>
          </li>
          {categories.slice(0, 5).map((c) => (
            <li key={c.id} className="whitespace-nowrap">
              <Link href={`/category/${c.slug}`} className="hover:text-ink">{c.name.replace(/ Branding$/, "")}</Link>
            </li>
          ))}
          <li className="ml-auto whitespace-nowrap">
            <Link href="/how-it-works" className="hover:text-ink">How ordering works</Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
