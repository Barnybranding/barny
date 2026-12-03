import Image from "next/image";
import Link from "next/link";
import { getCategoryRails } from "@/lib/catalogue";
import { ProductCard } from "@/components/product-card";
import { ProductRail } from "@/components/product-rail";
import { NewToBarny } from "@/components/new-to-barny";
import { ArrowRightIcon, BoxIcon, ChatIcon, CheckIcon, ClockIcon, PhoneIcon, SearchIcon } from "@/components/icons";
import { SITE } from "@/lib/site";

// Soft, low-saturation bands with a deeper edge in the same hue. Class names
// are written out in full so Tailwind can see them.
const RAIL_TINTS = [
  "border-[#4c1d95] bg-[#f1ecfa]",
  "border-[#e07a10] bg-[#fdf0e1]",
  "border-[#2f7d55] bg-[#e8f4ec]",
  "border-[#2a64a8] bg-[#e8f0fa]",
  "border-[#b04459] bg-[#faeaed]",
  "border-[#9a7424] bg-[#f6f0e0]",
];

export default async function HomePage() {
  const rails = await getCategoryRails(10);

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

      <NewToBarny />

      <section className="container-page mt-10" aria-labelledby="categories-heading">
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

      {rails.map(({ category, products }, index) => (
        <section key={category.id} id={`cat-${category.slug}`} className="container-page mt-10 scroll-mt-48" aria-labelledby={`rail-${category.slug}`}>
          <div className={`flex items-center justify-between gap-4 rounded-[10px] border-l-[3px] px-4 py-4 sm:px-6 ${RAIL_TINTS[index % RAIL_TINTS.length]}`}>
            <div>
              <h2 id={`rail-${category.slug}`} className="text-xl font-bold tracking-tight sm:text-2xl">{category.name}</h2>
              <p className="mt-0.5 text-sm text-ink/60">{category.productCount} products</p>
            </div>
            <Link href={`/category/${category.slug}`} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-ink hover:underline">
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
        </section>
      ))}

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
