import Link from "next/link";
import { getCategories } from "@/lib/catalogue";
import { SITE } from "@/lib/site";
import { MailIcon, PhoneIcon } from "./icons";

export async function SiteFooter() {
  const categories = await getCategories();
  return (
    <footer className="mt-24 bg-midnight pb-24 text-white/70 md:pb-0">
      <div className="container-page grid gap-12 py-16 md:grid-cols-[1.2fr_2fr_1fr]">
        <div>
          <p className="display text-3xl text-white">{SITE.name}</p>
          <div className="rule mt-4" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed">{SITE.tagline}</p>
          <ul className="mt-6 space-y-3 text-sm">
            <li>
              <a href={SITE.phoneHref} className="flex items-center gap-3 hover:text-white"><PhoneIcon className="size-4 text-gold" /> {SITE.phone}</a>
            </li>
            <li>
              <a href={`mailto:${SITE.email}`} className="flex items-center gap-3 hover:text-white"><MailIcon className="size-4 text-gold" /> {SITE.email}</a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Shop by category</p>
          <ul className="mt-5 grid grid-cols-1 gap-x-8 gap-y-2.5 text-sm sm:grid-cols-2">
            {categories.map((c) => (
              <li key={c.id}><Link href={`/category/${c.slug}`} className="hover:text-white">{c.name}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Company</p>
          <ul className="mt-5 space-y-2.5 text-sm">
            <li><Link href="/about" className="hover:text-white">About us</Link></li>
            <li><Link href="/how-it-works" className="hover:text-white">How ordering works</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
            <li><a href="/account/login.html" className="hover:text-white">Customer sign in</a></li>
            <li><a href="/admin/login.html" className="hover:text-white">Staff sign in</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-6 text-[11px] uppercase tracking-[0.16em] text-white/40">
          © {SITE.name} · Since {SITE.foundedYear}
        </p>
      </div>
    </footer>
  );
}
