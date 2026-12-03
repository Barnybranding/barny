import Image from "next/image";
import Link from "next/link";
import { priceLabel, type Product } from "@/lib/catalogue";
import { QuickAdd } from "./quick-add";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  return (
    <div className="card relative flex flex-col overflow-hidden transition-shadow hover:shadow-[0_8px_28px_rgb(29_27_34/0.12)]">
    <Link href={`/products/${product.slug}`} className="group flex flex-1 flex-col">
      <div className="relative aspect-square bg-page">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 280px, (min-width: 768px) 30vw, 50vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid h-full place-items-center text-sm text-muted">No photo yet</div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted">{product.categoryName.replace(/ Branding$/, "")}</p>
        <h3 className="text-sm font-semibold leading-snug text-ink sm:text-base">{product.name}</h3>
        <p className="mt-auto pt-2 text-sm font-semibold text-plum">{priceLabel(product)}</p>
      </div>
    </Link>
    <QuickAdd product={product} />
    </div>
  );
}

export function ProductGrid({ products, priorityCount = 0 }: { products: Product[]; priorityCount?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}
