import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ArrowRightIcon } from "@/components/icons";
import { getService, SERVICES } from "@/lib/services";
import { SITE } from "@/lib/site";

export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const service = getService((await params).slug);
  if (!service) return { title: "Service not found" };
  return {
    title: service.seoTitle,
    description: service.seoDescription,
    alternates: { canonical: `/services/${service.slug}` },
  };
}

async function ServiceContent({ params }: Pick<PageProps<"/services/[slug]">, "params">) {
  const service = getService((await params).slug);
  if (!service) notFound();
  const quoteHref = `/request-quote?service=${service.slug}`;
  return (
    <>
      <Breadcrumbs items={[{ name: "Services", href: "/services" }, { name: service.name, href: `/services/${service.slug}` }]} />
      <p className="eyebrow mt-6">{service.name}</p>
      <h1 className="mt-2 max-w-3xl text-3xl font-extrabold tracking-tight text-plum sm:text-4xl">{service.heading}</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">{service.intro}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={quoteHref} className="btn-primary">Request a corporate quote <ArrowRightIcon /></Link>
        <a href={SITE.phoneHref} className="btn-secondary">Discuss your project: {SITE.phone}</a>
      </div>

      <h2 className="mt-14 text-2xl font-bold tracking-tight">What we handle</h2>
      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {service.items.map((i) => (
          <li key={i.name} className="rounded-2xl border border-line bg-surface p-6">
            <p className="font-bold">{i.name}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">{i.text}</p>
          </li>
        ))}
      </ul>

      <section className="mt-14 rounded-2xl bg-plum p-8 text-white sm:p-10">
        <h2 className="text-2xl font-bold">Tell us what you need</h2>
        <p className="mt-2 max-w-2xl text-white/80">
          Send your brief, quantities and date. We will come back to you to confirm the specification and price before anything is produced.
        </p>
        <Link href={quoteHref} className="btn mt-6 bg-brand text-ink hover:brightness-95">Request a corporate quote</Link>
      </section>

      <h2 className="mt-14 text-xl font-bold tracking-tight">Other services</h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {SERVICES.filter((s) => s.slug !== service.slug).map((s) => (
          <li key={s.slug}>
            <Link href={`/services/${s.slug}`} className="block rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold hover:border-plum hover:text-plum">{s.name}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function ServicePage(props: PageProps<"/services/[slug]">) {
  return (
    <div className="container-page py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-line/60" />}>
        <ServiceContent params={props.params} />
      </Suspense>
    </div>
  );
}
