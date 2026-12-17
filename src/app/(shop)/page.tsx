import Image from "next/image";
import Link from "next/link";
import { getCategories } from "@/lib/catalogue";
import { ArrowRightIcon, BoxIcon, ChatIcon, CheckIcon, ClockIcon, GridIcon, UserIcon } from "@/components/icons";
import { SERVICES, STRENGTHS } from "@/lib/services";
import { SITE } from "@/lib/site";

const strengthIcons = [GridIcon, UserIcon, BoxIcon, CheckIcon, CheckIcon, ClockIcon];

export default async function HomePage() {
  const categories = await getCategories();

  return (
    <div className="bg-surface">
      <section className="container-page grid items-center gap-10 py-12 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <div>
          <p className="eyebrow">Corporate branding · Print production · Merchandise</p>
          <h1 className="mt-4 text-4xl font-extrabold leading-[1.1] tracking-tight text-plum sm:text-5xl lg:text-6xl">
            Brands Deserve More Than Just Printing.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            We deliver comprehensive corporate branding, print production and merchandise solutions for businesses, institutions and
            organisations.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/request-quote" className="btn-primary">Request a Corporate Quote <ArrowRightIcon /></Link>
            <Link href="/services" className="btn-secondary">Explore Our Services</Link>
          </div>
        </div>
        <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-page">
          <Image
            src="/images/hero-branding.jpg"
            alt="Branded drinkware, packaging, stationery and shopping bags in Barny purple and yellow"
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      </section>

      <section className="border-t border-line py-16 lg:py-20" aria-labelledby="services-heading">
        <div className="container-page">
          <h2 id="services-heading" className="text-2xl font-extrabold tracking-tight text-plum sm:text-3xl">What we do</h2>
          <ul className="mt-10 grid gap-6 md:grid-cols-2">
            {SERVICES.map((s) => (
              <li key={s.slug}>
                <Link href={`/services/${s.slug}`} className="group flex h-full flex-col rounded-2xl border border-line p-7 transition-colors hover:border-plum sm:p-9">
                  <span aria-hidden className="h-1 w-10 rounded-full bg-brand" />
                  <span className="mt-5 text-xl font-extrabold tracking-tight">{s.name}</span>
                  <span className="mt-3 leading-relaxed text-muted">{s.summary}</span>
                  <span className="mt-4 text-sm text-muted">{s.items.slice(0, 4).map((i) => i.name).join(" · ")}</span>
                  <span className="mt-6 flex items-center gap-1.5 text-sm font-bold text-plum group-hover:underline">Learn more <ArrowRightIcon /></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-plum py-16 text-white lg:py-20" aria-labelledby="why-heading">
        <div className="container-page">
          <h2 id="why-heading" className="text-2xl font-extrabold uppercase tracking-tight sm:text-3xl">Why organisations choose Barny</h2>
          <ul className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {STRENGTHS.map((s, i) => {
              const Icon = strengthIcons[i];
              return (
                <li key={s.title}>
                  <Icon className="size-6 text-brand" />
                  <p className="mt-3 font-bold">{s.title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-white/80">{s.text}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="py-16 lg:py-20" aria-labelledby="process-heading">
        <div className="container-page">
          <h2 id="process-heading" className="text-2xl font-extrabold tracking-tight text-plum sm:text-3xl">How a project runs</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-4">
            {[
              { title: "Brief", text: "You tell us what you need, how many, where and by when." },
              { title: "Specification and quote", text: "We confirm materials, artwork and quantities, then send your price." },
              { title: "Production", text: "Once you approve, we produce and check the work." },
              { title: "Delivery and installation", text: "We deliver, and install where the job calls for it." },
            ].map((step, i) => (
              <li key={step.title} className="border-t-2 border-brand pt-4">
                <p className="text-xs font-semibold text-muted">Step {i + 1}</p>
                <p className="mt-1 font-bold">{step.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-line py-16 lg:py-20" aria-labelledby="ranges-heading">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="ranges-heading" className="text-2xl font-extrabold tracking-tight text-plum sm:text-3xl">Product ranges</h2>
              <p className="mt-2 max-w-xl text-muted">Items we produce in quantity, on their own or as part of a wider project.</p>
            </div>
            <Link href="/categories" className="flex items-center gap-1.5 text-sm font-bold text-plum hover:underline">View all products <ArrowRightIcon /></Link>
          </div>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/category/${c.slug}`} className="flex h-full items-center justify-between gap-3 rounded-xl border border-line px-5 py-4 text-sm font-semibold hover:border-plum hover:text-plum">
                  {c.name}
                  <ArrowRightIcon className="size-4 shrink-0 opacity-40" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-page pb-4">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-brand-soft p-8 md:flex-row md:items-center md:p-12">
          <div>
            <p className="text-2xl font-extrabold tracking-tight text-plum">Planning a branding or production project?</p>
            <p className="mt-2 text-muted">Send us your brief and we will confirm the details and price.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/request-quote" className="btn-primary">Request a Corporate Quote</Link>
            <a href={SITE.phoneHref} className="btn-secondary">
              <ChatIcon className="size-4" /> Discuss Your Project
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
