import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCategories, getCategory, getProductsInCategory } from "@/lib/catalogue";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductGrid } from "@/components/product-card";
import { GridSkeleton } from "@/components/skeletons";
import { panelFor } from "@/lib/panels";

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) return { title: "Category not found" };
  return {
    title: category.name,
    description: category.description ?? `Order ${category.name.toLowerCase()} from Barny Branding Co.: ${category.productCount} products, quoted to your quantity and budget.`,
    alternates: { canonical: `/category/${category.slug}` },
    openGraph: category.coverImage ? { images: [category.coverImage] } : undefined,
  };
}

async function CategoryContent({ params }: Pick<PageProps<"/category/[slug]">, "params">) {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) notFound();
  const [products, categories] = await Promise.all([getProductsInCategory(category.id), getCategories()]);
  const look = panelFor(Math.max(0, categories.findIndex((c) => c.id === category.id)));
  return (
    <>
      <Breadcrumbs items={[{ name: "All categories", href: "/categories" }, { name: category.name, href: `/category/${category.slug}` }]} />
      <div className={`mt-4 rounded-2xl p-5 sm:p-8 ${look.panel}`}>
        <h1 className={`text-3xl font-extrabold tracking-tight sm:text-4xl ${look.title}`}>{category.name}</h1>
        <p className={`mt-2 max-w-2xl font-medium ${look.sub}`}>
          {category.description ?? `${products.length} products. Add what you need to your enquiry list and our team will confirm specifications and price.`}
        </p>
        <div className="mt-6 sm:mt-8">
          <ProductGrid products={products} priorityCount={4} />
        </div>
      </div>
    </>
  );
}

export default function CategoryPage(props: PageProps<"/category/[slug]">) {
  return (
    <div className="container-page py-8">
      <Suspense fallback={<GridSkeleton />}>
        <CategoryContent params={props.params} />
      </Suspense>
    </div>
  );
}
