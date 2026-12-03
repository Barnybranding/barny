import type { Metadata } from "next";
import { Suspense } from "react";
import { QuoteDocument } from "./quote-document";
import { SkeletonRows } from "@/components/portal/ui";

export const metadata: Metadata = { title: "Quote", robots: { index: false } };

async function Loaded({ params }: Pick<PageProps<"/account/orders/[id]/quote">, "params">) {
  const { id } = await params;
  return <QuoteDocument orderId={id} />;
}

export default function QuotePage(props: PageProps<"/account/orders/[id]/quote">) {
  return (
    <Suspense fallback={<SkeletonRows rows={3} height="h-28" />}>
      <Loaded params={props.params} />
    </Suspense>
  );
}
