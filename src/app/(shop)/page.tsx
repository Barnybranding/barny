import Image from "next/image";
import Link from "next/link";
import { getCategories, getCategoryRails, getFeaturedProducts } from "@/lib/catalogue";
import { ProductCard } from "@/components/product-card";
import { ProductRail } from "@/components/product-rail";
import { NewToBarny } from "@/components/new-to-barny";
import { ArrowRightIcon, BoxIcon, ChatIcon, CheckIcon, ClockIcon, GridIcon, PhoneIcon, SearchIcon, UserIcon } from "@/components/icons";
import { panelFor } from "@/lib/panels";
import { SITE } from "@/lib/site";

export default async function HomePage() {
  const [rails, allCategories, popular] = await Promise.all([getCategoryRails(10), getCategories(), getFeaturedProducts(10)]);

  return (
    <>
      <section className="bg-surface">
        <div className="container-page py-6 lg:grid lg:grid-cols-[240px_minmax(0,1fr)_250px] lg:gap-5 lg:py-6">
          <nav aria-label="Categories" className="relative hidden lg:block">
            <div className="absolute inset-0 flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
              <p className="border-b border-line px-4 py-3 text-sm font-bold">Shop by category</p>
              <ul className="flex-1 overflow-y-auto py-1">
                {allCategories.map((c) => (
                  <li key={c.id}>
                    <Link href={`/category/${c.slug}`} className="flex items-center justify-between gap-2 px-4 py-2 text-sm hover:bg-plum-soft hover:text-plum">
                      <span className="truncate">{c.name.replace(/ Branding$/, "")}</span>
                      <ArrowRightIcon className="size-3.5 shrink-0 opacity-40" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          <div className="grid items-center gap-6 md:grid-cols-2 md:gap-10 lg:grid-cols-1 lg:gap-6 lg:px-2">
            <div>
              <p className="eyebrow">Printing · Signage · Branded merchandise</p>
              <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                Branding that gets your organisation noticed.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                Business cards, banners, ID cards, uniforms, signage and gifts for businesses, schools, churches and events. Pick what you
                need, agree the price with our team, and we produce and deliver.
              </p>

              <form action="/search" role="search" className="mt-6 flex md:hidden">
                <label htmlFor="hero-search" className="sr-only">Search products</label>
                <div className="flex w-full items-center rounded-full border border-line bg-page pl-4">
                  <SearchIcon className="size-4 text-muted" />
                  <input id="hero-search" name="q" type="search" placeholder="What do you need printed?" className="w-full bg-transparent px-3 py-3 text-sm outline-none" />
                </div>
              </form>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/categories" className="btn-primary">Browse products <ArrowRightIcon /></Link>
                <Link href="/how-it-works" className="btn-secondary">How ordering works</Link>
              </div>
              <a href={SITE.phoneHref} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-plum hover:underline">
                <PhoneIcon className="size-4" /> Prefer to talk? Call {SITE.phone}
              </a>
            </div>
            <div className="relative aspect-[3/2] overflow-hidden rounded-[var(--radius-card)] bg-page">
              <Image
                src="/images/hero-branding.jpg"
                alt="Branded drinkware, packaging, stationery and shopping bags in Barny purple and yellow"
                fill
                priority
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </div>

          </div>

          <aside className="hidden flex-col gap-3 lg:flex" aria-label="Quick help">
            <a href={SITE.phoneHref} className="flex items-center gap-3 rounded-2xl border border-line p-4 hover:border-plum">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand"><PhoneIcon /></span>
              <span><span className="block text-sm font-bold">Call to order</span><span className="block text-xs text-muted">{SITE.phone}</span></span>
            </a>
            <Link href="/how-it-works" className="flex items-center gap-3 rounded-2xl border border-line p-4 hover:border-plum">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand"><ChatIcon /></span>
              <span><span className="block text-sm font-bold">How ordering works</span><span className="block text-xs text-muted">Quote, chat, approve, deliver</span></span>
            </Link>
            <div className="flex items-center gap-3 rounded-2xl border border-line p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand"><BoxIcon /></span>
              <span><span className="block text-sm font-bold">Delivery across Nigeria</span><span className="block text-xs text-muted">Updates at every stage</span></span>
            </div>
            <div className="flex flex-1 flex-col justify-between gap-4 rounded-2xl bg-plum p-5 text-white">
              <div>
                <p className="text-xl font-extrabold leading-snug">Bring your brand to life</p>
                <p className="mt-2 text-sm text-white/80">Print · Signage · Promotional</p>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {["Business cards and stationery", "Banners, posters and signage", "ID cards and uniforms", "Gifts and branded merchandise"].map((t) => (
                    <li key={t} className="flex items-center gap-2"><CheckIcon className="size-4 shrink-0 text-brand" />{t}</li>
                  ))}
                </ul>
              </div>
              <Link href="/categories" className="btn bg-brand text-ink hover:brightness-95">Start an order</Link>
            </div>
          </aside>
        </div>
      </section>

      <section className="container-page mt-5" aria-label="Why order from Barny">
        <ul className="grid divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            { icon: CheckIcon, title: "Quality assured", text: "Professional finishing" },
            { icon: BoxIcon, title: "Reliable delivery", text: "Clear production updates" },
            { icon: PhoneIcon, title: "Ordering support", text: "Call or chat with our team" },
          ].map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-center justify-center gap-3 px-4 py-3.5">
              <Icon className="size-6 shrink-0 text-brand" />
              <span><span className="block text-sm font-bold">{title}</span><span className="block text-xs text-muted">{text}</span></span>
            </li>
          ))}
        </ul>
      </section>

      <NewToBarny />

      <section className="container-page mt-6" aria-label="Quick links">
        <ul className="grid grid-cols-3 gap-2 rounded-2xl border border-line bg-surface p-3 sm:grid-cols-5 sm:p-4">
          {[
            { icon: PhoneIcon, label: "Call to order", sub: "Talk to our team", href: SITE.phoneHref },
            { icon: GridIcon, label: "All categories", sub: "Browse everything", href: "/categories" },
            { icon: ChatIcon, label: "How it works", sub: "Quote to delivery", href: "/how-it-works" },
            { icon: UserIcon, label: "Your orders", sub: "Track and re-order", href: "/account" },
            { icon: BoxIcon, label: "Custom projects", sub: "Not in the catalogue?", href: "/contact" },
          ].map(({ icon: Icon, label, sub, href }) => (
            <li key={label}>
              <Link href={href} className="flex flex-col items-center gap-1.5 rounded-xl px-1 py-2 text-center hover:bg-plum-soft">
                <span className="grid size-12 place-items-center rounded-full bg-brand-soft text-brand"><Icon className="size-5" /></span>
                <span className="text-xs font-bold sm:text-sm">{label}</span>
                <span className="hidden text-xs text-muted sm:block">{sub}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {popular.length > 0 && (
        <section className="container-page mt-8" aria-labelledby="popular-heading">
          <div className="rounded-2xl border border-line bg-surface px-4 pb-4 pt-5 sm:px-6 sm:pb-6">
            <div className="flex items-center justify-between gap-4">
              <h2 id="popular-heading" className="text-xl font-extrabold tracking-tight sm:text-2xl">Popular right now</h2>
              <Link href="/categories" className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-plum hover:underline">All categories <ArrowRightIcon /></Link>
            </div>
            <div className="mt-4">
              <ProductRail label="Popular right now">
                {popular.map((p) => (
                  <li key={p.id} className="w-40 shrink-0 snap-start sm:w-52 lg:w-56">
                    <ProductCard product={p} />
                  </li>
                ))}
              </ProductRail>
            </div>
          </div>
        </section>
      )}

      <section className="container-page mt-10 lg:hidden" aria-labelledby="categories-heading">
        <h2 id="categories-heading" className="text-xl font-bold tracking-tight">Shop by category</h2>
        <ul className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {rails.map(({ category }) => (
            <li key={category.id} className="shrink-0">
              <a href={`#cat-${category.slug}`} className="block rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium hover:border-plum hover:text-plum">
                {category.name.replace(/ Branding$/, "")}
              </a>
            </li>
          ))}
        </ul>
      </section>

      {rails.map(({ category, products }, index) => {
        const look = panelFor(Math.max(0, allCategories.findIndex((c) => c.id === category.id)));
        return (
          <section key={category.id} id={`cat-${category.slug}`} className="container-page mt-8 scroll-mt-48" aria-labelledby={`rail-${category.slug}`}>
            <div className={`rounded-2xl px-4 pb-4 pt-5 sm:px-6 sm:pb-6 sm:pt-6 ${look.panel}`}>
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <h2 id={`rail-${category.slug}`} className={`text-xl font-extrabold tracking-tight sm:text-2xl ${look.title}`}>{category.name}</h2>
                  <p className={`mt-0.5 text-sm font-medium ${look.sub}`}>{category.productCount} products</p>
                </div>
                <Link href={`/category/${category.slug}`} className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold shadow-sm hover:shadow-md ${look.pill}`}>
                  See all <ArrowRightIcon />
                </Link>
              </div>
              <div className="mt-4">
                <ProductRail label={category.name}>
                  {products.map((p) => (
                    <li key={p.id} className="w-40 shrink-0 snap-start sm:w-52 lg:w-56">
                      <ProductCard product={p} priority={index === 0 && p === products[0]} />
                    </li>
                  ))}
                </ProductRail>
              </div>
            </div>
          </section>
        );
      })}

      <section className="container-page mt-14" aria-labelledby="how-heading">
        <div className="card p-6 sm:p-10">
          <h2 id="how-heading" className="text-2xl font-bold tracking-tight">How ordering works</h2>
          <ol className="mt-6 grid gap-6 md:grid-cols-3">
            {[
              { icon: BoxIcon, title: "Choose your products", text: "Add what you need to your quote cart with quantities and any notes about sizes, colours or artwork." },
              { icon: ChatIcon, title: "Agree the details", text: "Our team picks up your request, confirms specifications and artwork with you in chat, and sends your price." },
              { icon: CheckIcon, title: "We produce and deliver", text: "Once you approve, we print, finish and deliver — and you can follow every stage from your account." },
            ].map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand"><Icon /></span>
                <div>
                  <p className="text-xs font-semibold text-muted">Step {i + 1}</p>
                  <p className="font-semibold">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page mt-14" aria-labelledby="why-heading">
        <h2 id="why-heading" className="text-2xl font-bold tracking-tight">Why organisations choose Barny</h2>
        <ul className="mt-6 grid gap-5 md:grid-cols-3">
          {[
            { icon: CheckIcon, title: "Quality finishing", text: "Materials, colours and formats chosen for how each item will be used, so it looks right and lasts." },
            { icon: ClockIcon, title: "Swift production", text: "A clear process from requirements and artwork approval into production, with fewer avoidable delays." },
            { icon: BoxIcon, title: "Reliable delivery", text: "Prompt dispatch or collection once quality checks are done, with updates so you know when to expect it." },
          ].map(({ icon: Icon, title, text }) => (
            <li key={title} className="card p-6">
              <Icon className="size-6 text-plum" />
              <p className="mt-3 font-semibold">{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-page mt-14">
        <div className="flex flex-col items-start justify-between gap-5 rounded-[var(--radius-card)] bg-plum p-8 text-white md:flex-row md:items-center md:p-10">
          <div>
            <p className="text-xl font-bold">Have a custom project in mind?</p>
            <p className="mt-1 text-white/80">Vehicle wraps, interiors, event kits and anything not in the catalogue.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/contact" className="btn bg-white text-plum hover:bg-brand-soft">Tell us about it</Link>
            <a href={SITE.phoneHref} className="btn border border-white/40 text-white hover:bg-white/10">Call {SITE.phone}</a>
          </div>
        </div>
      </section>
    </>
  );
}
