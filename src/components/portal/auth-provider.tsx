"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase-browser";
import type { Role } from "@/lib/portal/types";

// mfa: for staff, whether this sign-in has passed the authenticator-app check.
//   ok = verified, verify = has an authenticator and must enter a code,
//   enroll = must set one up first, na = not staff.
export type MfaState = "ok" | "verify" | "enroll" | "na";
type AuthState = { loading: boolean; session: Session | null; userId: string | null; email: string | null; role: Role | null; mfa: MfaState };
const EMPTY: AuthState = { loading: false, session: null, userId: null, email: null, role: null, mfa: "na" };

const Ctx = createContext<AuthState>({ ...EMPTY, loading: true });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ ...EMPTY, loading: true });

  useEffect(() => {
    const supabase = getSupabase();
    let cancelled = false;

    async function resolve(session: Session | null) {
      if (!session) {
        if (!cancelled) setState(EMPTY);
        return;
      }
      const { data: staffRole } = await supabase.rpc("staff_role");
      const role: Role = staffRole === "super_admin" ? "super_admin" : staffRole === "agent" ? "agent" : "customer";
      let mfa: MfaState = "na";
      if (role !== "customer") {
        const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        mfa = aal?.currentLevel === "aal2" ? "ok" : aal?.nextLevel === "aal2" ? "verify" : "enroll";
      }
      if (!cancelled) setState({ loading: false, session, userId: session.user.id, email: session.user.email ?? null, role, mfa });
    }

    supabase.auth.getSession().then(({ data }) => resolve(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Token refreshes keep the same user and role; only re-resolve on real changes.
      if (event === "TOKEN_REFRESHED") return;
      setTimeout(() => resolve(session), 0);
    });
    return () => { cancelled = true; data.subscription.unsubscribe(); };
  }, []);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

type Allow = "customer" | "staff" | "super_admin";

// Renders children only for an allowed, signed-in user; otherwise redirects.
export function RequireAuth({ allow, loginPath, children, fallback }: { allow: Allow; loginPath: string; children: React.ReactNode; fallback: React.ReactNode }) {
  const { loading, session, role, mfa } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const permitted =
    allow === "customer" ? role === "customer" : allow === "staff" ? role === "agent" || role === "super_admin" : role === "super_admin";

  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.replace(`${loginPath}?returnTo=${encodeURIComponent(pathname)}`);
    } else if (!permitted) {
      router.replace(role === "customer" ? "/account" : "/admin");
    } else if (allow !== "customer" && mfa !== "ok") {
      router.replace(`/admin/verify?returnTo=${encodeURIComponent(pathname)}`);
    }
  }, [loading, session, permitted, role, mfa, allow, loginPath, pathname, router]);

  if (loading || !session || !permitted || (allow !== "customer" && mfa !== "ok")) return <>{fallback}</>;
  return <>{children}</>;
}
