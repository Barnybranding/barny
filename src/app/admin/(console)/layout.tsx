import { Suspense } from "react";
import { RequireAuth } from "@/components/portal/auth-provider";
import { ConsoleFrame } from "@/components/portal/console-frame";
import { SkeletonRows } from "@/components/portal/ui";

export default function ConsoleLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl p-6"><SkeletonRows rows={3} /></div>}>
    <RequireAuth allow="staff" loginPath="/admin/login" fallback={<div className="mx-auto max-w-5xl p-6"><SkeletonRows rows={3} /></div>}>
      <ConsoleFrame>{children}</ConsoleFrame>
    </RequireAuth>
    </Suspense>
  );
}
