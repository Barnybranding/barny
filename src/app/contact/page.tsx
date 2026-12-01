import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ChatIcon, MailIcon, PhoneIcon } from "@/components/icons";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact us",
  description: `Talk to Barny Branding Co. about an order, quotation, custom project or production update. Call ${SITE.phone} or email ${SITE.email}.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const options = [
    { icon: PhoneIcon, title: "Call us", detail: SITE.phone, href: SITE.phoneHref, note: "Best for urgent jobs and custom projects." },
    { icon: MailIcon, title: "Email us", detail: SITE.email, href: `mailto:${SITE.email}`, note: "Send briefs, artwork or bulk enquiries." },
    { icon: ChatIcon, title: "Chat about an order", detail: "From your account", href: "/account/dashboard.html", note: "Every quote has its own chat with the agent handling it." },
  ];
  return (
    <div className="container-page max-w-4xl py-8">
      <Breadcrumbs items={[{ name: "Contact", href: "/contact" }]} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Contact Barny Branding Co.</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        Talk to our team about an order, a quotation, a custom branding project or a production update.
      </p>
      <ul className="mt-10 grid gap-5 md:grid-cols-3">
        {options.map(({ icon: Icon, title, detail, href, note }) => (
          <li key={title}>
            <a href={href} className="card block h-full p-6 hover:shadow-[0_8px_28px_rgb(29_27_34/0.12)]">
              <Icon className="size-6 text-plum" />
              <p className="mt-3 font-semibold">{title}</p>
              <p className="mt-1 font-semibold text-plum">{detail}</p>
              <p className="mt-2 text-sm text-muted">{note}</p>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-10 text-muted">
        Already know what you need? <Link href="/categories" className="font-semibold text-plum underline">Browse products</Link> and send a quote request
        online.
      </p>
    </div>
  );
}
