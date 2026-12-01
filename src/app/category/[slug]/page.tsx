import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCategories, getCategory, getProductsInCategory } from "@/lib/catalogue";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductGrid } from "@/components/product-card";
import { GridSkeleton } from "@/components/skeletons";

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
  const products = await getProductsInCategory(category.id);
  return (
    <>
      <Breadcrumbs items={[{ name: "All categories", href: "/categories" }, { name: category.name, href: `/category/${category.slug}` }]} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight">{category.name}</h1>
      <p className="mt-2 max-w-2xl text-muted">
        {category.description ?? `${products.length} products. Add what you need to your quote cart and our team will confirm specifications and price.`}
      </p>
      <div className="mt-8">
        <ProductGrid products={products} priorityCount={4} />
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
