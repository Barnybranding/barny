import type { Metadata } from "next";
import { preconnect, preload } from "react-dom";
import { AuthProvider } from "@/components/portal/auth-provider";

export const metadata: Metadata = { title: { default: "Staff console", template: "%s | Staff console" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  // The staff sign-in uses Cloudflare's bot check; warm the connection early.
  preconnect("https://challenges.cloudflare.com");
  preload("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", { as: "script" });
  return <AuthProvider>{children}</AuthProvider>;
}
