import { Suspense } from "react";
import { RequireAuth } from "@/components/portal/auth-provider";
import { PortalFrame } from "@/components/portal/portal-frame";
import { SkeletonRows } from "@/components/portal/ui";

export default function PortalLayout({ children }: LayoutProps<"/account">) {
  return (
    <Suspense fallback={<div className="container-page py-10"><SkeletonRows rows={3} /></div>}>
    <RequireAuth
      allow="customer"
      loginPath="/account/login"
      fallback={<div className="container-page py-10"><SkeletonRows rows={3} /></div>}
    >
      <PortalFrame>{children}</PortalFrame>
    </RequireAuth>
    </Suspense>
  );
}
