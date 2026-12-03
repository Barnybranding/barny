import type { MetadataRoute } from "next";
import { getAllProducts, getCategories } from "@/lib/catalogue";
import { SITE } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products] = await Promise.all([getCategories(), getAllProducts()]);
  const pages = ["", "/categories", "/how-it-works", "/about", "/contact", "/terms", "/privacy", "/refunds", "/artwork-policy"].map((path) => ({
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
