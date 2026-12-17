import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";

export const metadata: Metadata = {
  title: "About us",
  description: "Barny Branding Co. is a corporate branding and production partner for businesses, schools, institutions and organisations in Nigeria.",
  alternates: { canonical: "/about" },
};

const sections = [
  {
    title: "Our mission",
    text: "To help organisations look as capable as they are, with branding and production that is consistent, well made and delivered when promised.",
  },
  {
    title: "Who we work with",
    text: "Companies, schools and educational institutions, government and public bodies, non-profits, religious organisations and event organisers.",
  },
  {
    title: "What we do",
    text: "Strategic branding, commercial printing, indoor and outdoor signage, corporate stationery, product packaging, promotional gifts, branded apparel, vehicle branding, event and exhibition branding, ID materials and custom brand activation projects.",
  },
  {
    title: "How we work",
    text: "We bring design guidance, production and finishing together under one dependable partner. Every project is tailored to your identity, audience, usage, quantity, timeline and budget, so the finished materials are practical and consistent.",
  },
  {
    title: "What our products do",
    text: "They help your organisation look credible, attract attention, communicate clearly and stay memorable — across offices, events, packaging, uniforms, vehicles and every customer touchpoint.",
  },
];

export default function AboutPage() {
  return (
    <div className="container-page max-w-3xl py-8">
      <Breadcrumbs items={[{ name: "About us", href: "/about" }]} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">About Barny Branding Co.</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        A corporate branding and production partner. Since 2018 we have helped businesses, schools, churches, organisations and event
        teams present themselves clearly and consistently.
      </p>
      <div className="mt-10 space-y-8">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="text-xl font-bold">{s.title}</h2>
            <p className="mt-2 leading-relaxed text-muted">{s.text}</p>
          </section>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/request-quote" className="btn-primary">Request a corporate quote</Link>
        <Link href="/services" className="btn-secondary">Our services</Link>
      </div>
    </div>
  );
}
