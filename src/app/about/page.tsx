import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";

export const metadata: Metadata = {
  title: "About us",
  description: "Barny Branding Co. helps businesses, schools, churches and event teams turn ideas into clear, professional brand experiences.",
  alternates: { canonical: "/about" },
};

const sections = [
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
        Since 2018 we have helped businesses, schools, churches, organisations and event teams turn ideas into clear, professional and
        memorable brand experiences.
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
        <Link href="/categories" className="btn-primary">Browse products</Link>
        <Link href="/contact" className="btn-secondary">Contact us</Link>
      </div>
    </div>
  );
}
