import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ArrowRightIcon } from "@/components/icons";
import { SERVICES } from "@/lib/services";

export const metadata: Metadata = {
  title: "Our services",
  description:
    "Corporate and institutional branding, commercial print production, corporate merchandise and apparel, and event and campaign branding in Nigeria.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <div className="container-page py-10">
      <Breadcrumbs items={[{ name: "Services", href: "/services" }]} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-plum sm:text-4xl">Our services</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
        Four areas of work, planned together when your project needs more than one.
      </p>
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {SERVICES.map((s) => (
          <section key={s.slug} className="flex flex-col rounded-2xl border border-line bg-surface p-6 sm:p-8">
            <h2 className="text-xl font-extrabold tracking-tight text-plum">{s.name}</h2>
            <p className="mt-2 text-muted">{s.summary}</p>
            <ul className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
              {s.items.map((i) => (
                <li key={i.name} className="flex gap-2"><span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />{i.name}</li>
              ))}
            </ul>
            <Link href={`/services/${s.slug}`} className="mt-6 flex items-center gap-1.5 text-sm font-bold text-plum hover:underline">
              About this service <ArrowRightIcon />
            </Link>
          </section>
        ))}
      </div>
    </div>
  );
}
