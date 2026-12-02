import { Suspense } from "react";
import { OrderWorkspace } from "./order-workspace";
import { SkeletonRows } from "@/components/portal/ui";

async function Loaded({ params }: Pick<PageProps<"/admin/orders/[id]">, "params">) {
  const { id } = await params;
  return <OrderWorkspace orderId={id} />;
}

export default function AdminOrderPage(props: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<SkeletonRows rows={3} height="h-28" />}>
      <Loaded params={props.params} />
    </Suspense>
  );
}
