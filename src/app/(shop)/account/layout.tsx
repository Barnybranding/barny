import { AuthProvider } from "@/components/portal/auth-provider";

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return <AuthProvider>{children}</AuthProvider>;
}
