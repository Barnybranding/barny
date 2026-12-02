import { Suspense } from "react";
import { QueueView } from "./queue-view";
import { SkeletonRows } from "@/components/portal/ui";

export default function AdminHome() {
  return (
    <Suspense fallback={<SkeletonRows rows={4} />}>
      <QueueView />
    </Suspense>
  );
}
