import Link from "next/link";
import { getCategories } from "@/lib/catalogue";
import { SITE } from "@/lib/site";
import { SERVICES } from "@/lib/services";
import { MailIcon, PhoneIcon } from "./icons";

export async function SiteFooter() {
  const categories = await getCategories();
  return (
    <footer className="mt-16 bg-ink pb-24 text-white/75 md:pb-0">
      <div className="container-page grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-1">
          <p className="text-lg font-bold text-white">{SITE.name}</p>
          <p className="mt-3 text-sm leading-relaxed">{SITE.tagline}</p>
          <ul className="mt-5 space-y-2 text-sm">
            <li>
              <a href={SITE.phoneHref} className="flex items-center gap-2 hover:text-white"><PhoneIcon className="size-4" /> {SITE.phone}</a>
            </li>
            <li>
              <a href={`mailto:${SITE.email}`} className="flex items-center gap-2 hover:text-white"><MailIcon className="size-4" /> {SITE.email}</a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Services</p>
          <ul className="mt-4 space-y-2 text-sm">
            {SERVICES.map((s) => (
              <li key={s.slug}><Link href={`/services/${s.slug}`} className="hover:text-white">{s.name}</Link></li>
            ))}
            <li><Link href="/request-quote" className="font-semibold text-brand hover:text-white">Request a corporate quote</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Products</p>
          <ul className="mt-4 space-y-2 text-sm">
            {categories.map((c) => (
              <li key={c.id}><Link href={`/category/${c.slug}`} className="hover:text-white">{c.name}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Company</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/about" className="hover:text-white">About us</Link></li>
            <li><Link href="/how-it-works" className="hover:text-white">How ordering works</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
            <li><Link href="/account" className="hover:text-white">My account</Link></li>
            {SITE.linkedin && <li><a href={SITE.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-white">LinkedIn</a></li>}
            {SITE.whatsapp && <li><a href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noopener noreferrer" className="hover:text-white">WhatsApp</a></li>}
          </ul>
          <p className="mt-6 text-sm font-semibold text-white">Policies</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
            <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/refunds" className="hover:text-white">Refunds &amp; Cancellations</Link></li>
            <li><Link href="/artwork-policy" className="hover:text-white">Artwork &amp; Proofs</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-5 text-xs text-white/50">
          © {SITE.name} · Since {SITE.foundedYear} · Branding · Printing · Signage · Promotional materials
        </p>
      </div>
    </footer>
  );
}
