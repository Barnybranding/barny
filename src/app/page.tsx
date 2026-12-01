import Image from "next/image";
import Link from "next/link";
import { getCategoryRails } from "@/lib/catalogue";
import { ProductCard } from "@/components/product-card";
import { ProductRail } from "@/components/product-rail";
import { ArrowRightIcon, PhoneIcon, SearchIcon } from "@/components/icons";
import { SITE } from "@/lib/site";

const steps = [
  { title: "Choose your products", text: "Add what you need to your quote cart with quantities and notes on sizes, colours or artwork." },
  { title: "Agree the details", text: "Our team picks up your request and confirms specifications, artwork and price with you in chat." },
  { title: "We produce and deliver", text: "Once you approve, we print, finish and deliver — and you follow every stage from your account." },
];

const reasons = [
  { title: "Considered finishing", text: "Materials, colours and formats chosen for how each piece will be used, so it looks right and lasts." },
  { title: "A clear process", text: "From requirements and artwork approval into production, with fewer avoidable delays along the way." },
  { title: "Dependable delivery", text: "Prompt dispatch or collection once quality checks are done, with updates so you know what to expect." },
];

export default async function HomePage() {
  const rails = await getCategoryRails(10);
  const productTotal = rails.reduce((n, r) => n + r.category.productCount, 0);

  return (
    <>
      <section className="border-b border-line">
        <div className="container-page grid items-center gap-10 py-10 md:grid-cols-[1.05fr_1fr] md:gap-16 md:py-20">
          <div>
            <p className="eyebrow">Printing · Signage · Branded merchandise</p>
            <h1 className="display mt-6 text-[2.5rem] sm:text-5xl lg:text-[3.75rem]">
              Branding that gets your organisation <em className="text-plum">noticed.</em>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Business cards, banners, ID cards, uniforms, signage and gifts for businesses, schools, churches and events. Choose what you
              need, agree the price with our team, and we produce and deliver.
            </p>

            <form action="/search" role="search" className="mt-8 md:hidden">
              <label htmlFor="hero-search" className="sr-only">Search products</label>
              <div className="flex items-center border-b border-ink/30 pb-1">
                <SearchIcon className="size-4 text-muted" />
                <input id="hero-search" name="q" type="search" placeholder="What do you need printed?" className="w-full bg-transparent px-3 py-2.5 text-sm outline-none" />
              </div>
            </form>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/categories" className="btn-primary">Browse products <ArrowRightIcon /></Link>
              <Link href="/how-it-works" className="btn-secondary">How ordering works</Link>
            </div>
            <a href={SITE.phoneHref} className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-plum underline-offset-4 hover:underline">
              <PhoneIcon className="size-4" /> Prefer to talk? Call {SITE.phone}
            </a>
          </div>

          <div className="relative">
            <div className="absolute -bottom-3 -right-3 hidden h-full w-full border border-gold/60 md:block" aria-hidden />
            <div className="relative aspect-[3/2] overflow-hidden bg-surface md:aspect-[4/3]">
              <Image
                src="/images/hero-branding.jpg"
                alt="Branded drinkware, packaging, stationery and shopping bags in Barny purple and yellow"
                fill
                priority
                sizes="(min-width: 768px) 45vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Barny at a glance" className="border-b border-line bg-surface">
        <dl className="container-page grid grid-cols-2 divide-line py-6 md:grid-cols-4 md:divide-x">
          {[
            { k: "Since", v: String(SITE.foundedYear) },
            { k: "Products", v: String(productTotal) },
            { k: "Categories", v: String(rails.length) },
            { k: "Delivery", v: "Across Nigeria" },
          ].map((f) => (
            <div key={f.k} className="px-4 py-3 text-center">
              <dd className="display text-2xl text-plum sm:text-3xl">{f.v}</dd>
              <dt className="mt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-muted">{f.k}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section className="container-page mt-14" aria-labelledby="categories-heading">
        <p className="eyebrow">The range</p>
        <h2 id="categories-heading" className="display mt-4 text-3xl sm:text-4xl">Shop by category</h2>
        <ul className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {rails.map(({ category }) => (
            <li key={category.id} className="shrink-0">
              <a
                href={`#cat-${category.slug}`}
                className="block border border-line bg-surface px-4 py-2 text-[13px] font-medium transition-colors hover:border-plum hover:text-plum"
              >
                {category.name.replace(/ Branding$/, "")}
              </a>
            </li>
          ))}
        </ul>
      </section>

      {rails.map(({ category, products }, index) => (
        <section key={category.id} id={`cat-${category.slug}`} className="container-page mt-14 scroll-mt-48" aria-labelledby={`rail-${category.slug}`}>
          <div className="flex items-end justify-between gap-4 border-b border-line pb-4">
            <div>
              <h2 id={`rail-${category.slug}`} className="display text-2xl sm:text-3xl">{category.name}</h2>
              <p className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-muted">{category.productCount} products</p>
            </div>
            <Link href={`/category/${category.slug}`} className="flex shrink-0 items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-plum hover:text-midnight">
              See all <ArrowRightIcon />
            </Link>
          </div>
          <div className="mt-6">
            <ProductRail label={category.name}>
              {products.map((p) => (
                <li key={p.id} className="w-44 shrink-0 snap-start sm:w-56 lg:w-60">
                  <ProductCard product={p} priority={index === 0 && p === products[0]} />
                </li>
              ))}
            </ProductRail>
          </div>
        </section>
      ))}

      <section className="mt-20 bg-midnight text-white" aria-labelledby="how-heading">
        <div className="container-page py-16 md:py-20">
          <p className="eyebrow">Simple by design</p>
          <h2 id="how-heading" className="display mt-4 text-3xl sm:text-4xl">How ordering works</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-12">
            {steps.map((s, i) => (
              <li key={s.title} className="border-t border-white/20 pt-6">
                <span className="display text-5xl text-gold">0{i + 1}</span>
                <p className="mt-4 text-lg font-semibold">{s.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page mt-20" aria-labelledby="why-heading">
        <p className="eyebrow">Why Barny</p>
        <h2 id="why-heading" className="display mt-4 text-3xl sm:text-4xl">The details are the difference.</h2>
        <ul className="mt-10 grid gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-line">
          {reasons.map((r) => (
            <li key={r.title} className="md:px-8 md:first:pl-0 md:last:pr-0">
              <div className="rule" />
              <p className="mt-5 text-lg font-semibold">{r.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{r.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-page mt-20">
        <div className="flex flex-col items-start justify-between gap-6 bg-plum p-8 text-white md:flex-row md:items-center md:p-12">
          <div>
            <p className="display text-3xl sm:text-4xl">Have a custom project in mind?</p>
            <p className="mt-3 max-w-lg text-white/75">Vehicle wraps, interiors, event kits and anything not in the catalogue — tell us what you need.</p>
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
