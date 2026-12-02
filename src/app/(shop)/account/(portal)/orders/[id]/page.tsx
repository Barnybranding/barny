import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderView } from "./order-view";
import { SkeletonRows } from "@/components/portal/ui";

export const metadata: Metadata = { title: "Order details", robots: { index: false } };

async function Loaded({ params }: Pick<PageProps<"/account/orders/[id]">, "params">) {
  const { id } = await params;
  return <OrderView orderId={id} />;
}

export default function OrderPage(props: PageProps<"/account/orders/[id]">) {
  return (
    <Suspense fallback={<SkeletonRows rows={3} height="h-28" />}>
      <Loaded params={props.params} />
    </Suspense>
  );
}
