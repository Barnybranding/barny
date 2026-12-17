import Image from "next/image";
import Link from "next/link";
import { SERVICES } from "@/lib/services";
import { SITE } from "@/lib/site";
import { AccountLink, CartLink } from "./header-client";
import { MailIcon, PhoneIcon, SearchIcon } from "./icons";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
      <div className="hidden bg-plum text-xs text-white/90 md:block">
        <div className="container-page flex h-8 items-center justify-between">
          <span>Corporate branding and production for organisations across Nigeria</span>
          <a href={SITE.phoneHref} className="flex items-center gap-1.5 font-semibold text-white hover:underline">
            <PhoneIcon className="size-3.5" /> Discuss your project: {SITE.phone}
          </a>
        </div>
      </div>

      <div className="container-page flex h-16 items-center gap-3 md:h-20 md:gap-6">
        <Link href="/" className="shrink-0" aria-label={`${SITE.name} home`}>
          <Image src="/images/logo.jpg" alt={SITE.name} width={682} height={262} priority className="h-9 w-auto md:h-11" />
        </Link>

        <form action="/search" role="search" className="hidden flex-1 md:flex">
          <label htmlFor="site-search" className="sr-only">Search products</label>
          <div className="flex w-full items-center rounded-full border border-line bg-page pl-4 focus-within:border-plum">
            <SearchIcon className="size-4 text-muted" />
            <input
              id="site-search"
              name="q"
              type="search"
              placeholder="Search products and materials"
              className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
            />
            <button type="submit" className="m-1 rounded-full bg-brand px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-strong">
              Search
            </button>
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1">
          <a href={`mailto:${SITE.email}`} className="hidden items-center gap-2 px-3 py-2 text-sm font-semibold hover:bg-page lg:flex">
            <MailIcon /> Help
          </a>
          <AccountLink />
          <CartLink />
          <Link href="/request-quote" className="btn-primary whitespace-nowrap px-3 py-2 text-xs sm:px-5 sm:text-sm">
            <span className="sm:hidden">Get a quote</span>
            <span className="hidden sm:inline">Request a Corporate Quote</span>
          </Link>
        </div>
      </div>

      <nav aria-label="Main" className="hidden border-t border-line md:block">
        <ul className="container-page flex h-11 items-center gap-6 overflow-x-auto text-sm font-medium text-muted [scrollbar-width:none]">
          {SERVICES.map((service) => (
            <li key={service.slug} className="whitespace-nowrap">
              <Link href={`/services/${service.slug}`} className="hover:text-plum">{service.name.replace(/^Corporate & Institutional Branding$/, "Corporate Branding").replace(/ Production$/, "").replace(/^Corporate Merchandise & Apparel$/, "Merchandise & Apparel").replace(/ & Campaign/, "")}</Link>
            </li>
          ))}
          <li className="ml-auto whitespace-nowrap"><Link href="/categories" className="hover:text-ink">Products</Link></li>
          <li className="whitespace-nowrap"><Link href="/about" className="hover:text-ink">About us</Link></li>
          <li className="whitespace-nowrap"><Link href="/contact" className="hover:text-ink">Contact</Link></li>
        </ul>
      </nav>
    </header>
  );
}
