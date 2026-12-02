import type { Metadata } from "next";
import { AuthProvider } from "@/components/portal/auth-provider";

export const metadata: Metadata = { title: { default: "Staff console", template: "%s | Staff console" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AuthProvider>{children}</AuthProvider>;
}
