import Image from "next/image";
import Link from "next/link";
import { getCategories, getFeaturedProducts } from "@/lib/catalogue";
import { ProductGrid } from "@/components/product-card";
import { ArrowRightIcon, BoxIcon, ChatIcon, CheckIcon, ClockIcon, PhoneIcon, SearchIcon } from "@/components/icons";
import { SITE } from "@/lib/site";

export default async function HomePage() {
  const [categories, featured] = await Promise.all([getCategories(), getFeaturedProducts(8)]);

  return (
    <>
      <section className="bg-surface">
        <div className="container-page grid items-center gap-8 py-8 md:grid-cols-2 md:gap-12 md:py-16">
          <div>
            <p className="eyebrow">Printing · Signage · Branded merchandise</p>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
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
      </section>

      <section className="container-page mt-12" aria-labelledby="categories-heading">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 id="categories-heading" className="text-2xl font-bold tracking-tight">Shop by category</h2>
            <p className="mt-1 text-sm text-muted">Branding for every kind of organisation and occasion.</p>
          </div>
          <Link href="/categories" className="hidden text-sm font-semibold text-plum hover:underline sm:inline">See all</Link>
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-6">
          {categories.slice(0, 12).map((c) => (
            <li key={c.id}>
              <Link href={`/category/${c.slug}`} className="group card block overflow-hidden">
                <div className="relative aspect-[4/3] bg-page">
                  {c.coverImage && (
                    <Image src={c.coverImage} alt="" fill sizes="(min-width: 1024px) 200px, 50vw" className="object-cover transition-transform duration-300 group-hover:scale-[1.04]" />
                  )}
                </div>
                <div className="p-3">
                  <p className="text-sm font-semibold leading-snug">{c.name.replace(/ Branding$/, "")}</p>
                  <p className="mt-0.5 text-xs text-muted">{c.productCount} products</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/categories" className="btn-secondary mt-5 w-full sm:hidden">See all {categories.length} categories</Link>
      </section>

      <section className="container-page mt-14" aria-labelledby="popular-heading">
        <h2 id="popular-heading" className="text-2xl font-bold tracking-tight">Popular products</h2>
        <p className="mt-1 text-sm text-muted">A few of the items organisations order most.</p>
        <div className="mt-6">
          <ProductGrid products={featured} />
        </div>
      </section>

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
