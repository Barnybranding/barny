import type { MetadataRoute } from "next";
import { getAllProducts, getCategories } from "@/lib/catalogue";
import { SITE } from "@/lib/site";
import { SERVICES } from "@/lib/services";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products] = await Promise.all([getCategories(), getAllProducts()]);
  const pages = ["", "/services", ...SERVICES.map((s) => `/services/${s.slug}`), "/request-quote", "/categories", "/how-it-works", "/about", "/contact", "/terms", "/privacy", "/refunds", "/artwork-policy"].map((path) => ({
    url: `${SITE.url}${path}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.6,
  }));
  return [
    ...pages,
    ...categories.map((c) => ({ url: `${SITE.url}/category/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${SITE.url}/products/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
