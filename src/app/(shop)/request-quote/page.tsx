import type { Metadata } from "next";
import { Suspense } from "react";
import { preconnect } from "react-dom";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { MailIcon, PhoneIcon } from "@/components/icons";
import { SITE } from "@/lib/site";
import { QuoteForm } from "./quote-form";

export const metadata: Metadata = {
  title: "Request a corporate quote",
  description: "Send your branding, printing or merchandise brief to Barny Branding Co. We confirm the specification and price before production.",
  alternates: { canonical: "/request-quote" },
};

export default function RequestQuotePage() {
  preconnect("https://challenges.cloudflare.com");
  return (
    <div className="container-page max-w-3xl py-10">
      <Breadcrumbs items={[{ name: "Request a corporate quote", href: "/request-quote" }]} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-plum sm:text-4xl">Request a corporate quote</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        Tell us about your project. No account is needed, and there is nothing to pay at this stage.
      </p>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-2xl bg-line/60" />}>
        <QuoteForm />
      </Suspense>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
        <span>Prefer to talk?</span>
        <a href={SITE.phoneHref} className="flex items-center gap-2 font-semibold text-plum hover:underline"><PhoneIcon className="size-4" /> {SITE.phone}</a>
        <a href={`mailto:${SITE.email}`} className="flex items-center gap-2 font-semibold text-plum hover:underline"><MailIcon className="size-4" /> {SITE.email}</a>
        {SITE.whatsapp && <a href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-plum hover:underline">WhatsApp us</a>}
      </div>
    </div>
  );
}
