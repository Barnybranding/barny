import type { Metadata } from "next";
import { Suspense } from "react";
import { QuoteDocument } from "@/app/(shop)/account/(portal)/orders/[id]/quote/quote-document";
import { SkeletonRows } from "@/components/portal/ui";

export const metadata: Metadata = { title: "Quote" };

async function Loaded({ params }: Pick<PageProps<"/admin/orders/[id]/quote">, "params">) {
  const { id } = await params;
  return <QuoteDocument orderId={id} backHref={`/admin/orders/${id}`} backLabel="← Back to the order" viewer="staff" />;
}

export default function StaffQuotePage(props: PageProps<"/admin/orders/[id]/quote">) {
  return (
    <Suspense fallback={<SkeletonRows rows={3} height="h-28" />}>
      <Loaded params={props.params} />
    </Suspense>
  );
}
