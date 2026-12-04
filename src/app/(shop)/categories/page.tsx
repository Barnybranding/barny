import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { getCategories } from "@/lib/catalogue";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { panelFor } from "@/lib/panels";

export const metadata: Metadata = {
  title: "All categories",
  description: "Browse every Barny Branding category: corporate, school, church, events, signage, apparel, promotional gifts and more.",
  alternates: { canonical: "/categories" },
};

export default async function CategoriesPage() {
  const categories = await getCategories();
  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ name: "All categories", href: "/categories" }]} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight">All categories</h1>
      <p className="mt-2 text-muted">{categories.length} ways to brand your organisation.</p>
      <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c, i) => {
          const look = panelFor(i);
          return (
          <li key={c.id}>
            <Link href={`/category/${c.slug}`} className={`group flex items-center gap-4 rounded-2xl p-3 transition hover:shadow-[0_8px_28px_rgb(29_27_34/0.18)] ${look.panel}`}>
              <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-page">
                {c.coverImage && <Image src={c.coverImage} alt="" fill sizes="80px" className="object-cover" />}
              </div>
              <div>
                <p className={`font-extrabold leading-snug ${look.title}`}>{c.name}</p>
                <p className={`mt-0.5 text-sm font-medium ${look.sub}`}>{c.productCount} products</p>
              </div>
            </Link>
          </li>
          );
        })}
      </ul>
    </div>
  );
}
