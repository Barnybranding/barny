import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAllProducts, getProduct, getRelatedProducts, priceLabel, turnaroundLabel } from "@/lib/catalogue";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductGallery } from "@/components/product-gallery";
import { AddToQuote } from "@/components/add-to-quote";
import { ProductGrid } from "@/components/product-card";
import { ProductSkeleton } from "@/components/skeletons";
import { BoxIcon, ChatIcon, ClockIcon } from "@/components/icons";
import { SITE } from "@/lib/site";

export async function generateStaticParams() {
  return (await getAllProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Product not found" };
  const description =
    product.seoDescription ??
    `${product.name} from Barny Branding Co. ${product.shortDescription ?? product.description} Request a quote for your quantity and specification.`;
  return {
    title: product.seoTitle ?? `${product.name} printing`,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: { title: product.name, description, images: product.image ? [product.image] : undefined },
  };
}

async function ProductContent({ params }: Pick<PageProps<"/products/[slug]">, "params">) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const related = await getRelatedProducts(product, 4);
  const images = [product.image, ...product.gallery].filter((s): s is string => Boolean(s));
  const turnaround = turnaroundLabel(product);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription ?? product.description,
    image: images,
    category: product.categoryName,
    brand: { "@type": "Brand", name: SITE.name },
    ...(product.priceFrom != null
      ? { offers: { "@type": "Offer", priceCurrency: "NGN", price: product.priceFrom, availability: "https://schema.org/InStock", url: `${SITE.url}/products/${product.slug}` } }
      : {}),
  };

  return (
    <>
      <Breadcrumbs
        items={[
          { name: product.categoryName, href: `/category/${product.categorySlug}` },
          { name: product.name, href: `/products/${product.slug}` },
        ]}
      />
      <div className="mt-6 grid gap-8 md:grid-cols-2 lg:gap-14">
        <ProductGallery images={images} name={product.name} />
        <div>
          <p className="eyebrow">{product.categoryName}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{product.name}</h1>
          <p className="mt-3 text-lg leading-relaxed text-muted">{product.shortDescription ?? product.description}</p>
          <p className="mt-4 text-xl font-bold text-plum">{priceLabel(product)}</p>

          <ul className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            {product.minQuantity != null && (
              <li className="flex items-center gap-2"><BoxIcon className="size-4 text-plum" /> Minimum order {product.minQuantity.toLocaleString("en-NG")}</li>
            )}
            {turnaround && (
              <li className="flex items-center gap-2"><ClockIcon className="size-4 text-plum" /> Ready in {turnaround}</li>
            )}
            <li className="flex items-center gap-2"><ChatIcon className="size-4 text-plum" /> Specs and price agreed with our team</li>
          </ul>

          <AddToQuote
            product={{ id: product.id, slug: product.slug, name: product.name, image: product.image, categoryName: product.categoryName, minQuantity: product.minQuantity }}
          />

          <p className="mt-4 text-sm text-muted">
            Ordering in bulk or as part of a larger project?{" "}
            <Link href={`/request-quote?product=${encodeURIComponent(product.name)}`} className="font-semibold text-plum underline">Request a corporate quote</Link>
          </p>

          <div className="mt-8 rounded-[var(--radius-card)] bg-plum-soft p-5 text-sm leading-relaxed text-ink">
            <p className="font-semibold">How pricing works</p>
            <p className="mt-1 text-muted">
              Price depends on size, material, quantity and finishing. Add this to your enquiry list with your details; an agent confirms the
              specification and sends your price before anything is produced.
            </p>
          </div>

          {product.specs.length > 0 && (
            <section className="mt-8" aria-labelledby="specs-heading">
              <h2 id="specs-heading" className="text-lg font-bold">Specifications</h2>
              <dl className="mt-3 divide-y divide-line rounded-[var(--radius-card)] border border-line bg-surface">
                {product.specs.map((s) => (
                  <div key={s.label} className="grid grid-cols-3 gap-4 px-4 py-3 text-sm">
                    <dt className="font-medium text-muted">{s.label}</dt>
                    <dd className="col-span-2">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16" aria-labelledby="related-heading">
          <h2 id="related-heading" className="text-2xl font-bold tracking-tight">More in {product.categoryName}</h2>
          <div className="mt-6"><ProductGrid products={related} /></div>
        </section>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}

export default function ProductPage(props: PageProps<"/products/[slug]">) {
  return (
    <div className="container-page py-8">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductContent params={props.params} />
      </Suspense>
    </div>
  );
}
