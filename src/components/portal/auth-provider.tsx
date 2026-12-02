"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase-browser";
import type { Role } from "@/lib/portal/types";

type AuthState = { loading: boolean; session: Session | null; userId: string | null; email: string | null; role: Role | null };

const Ctx = createContext<AuthState>({ loading: true, session: null, userId: null, email: null, role: null });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ loading: true, session: null, userId: null, email: null, role: null });

  useEffect(() => {
    const supabase = getSupabase();
    let cancelled = false;

    async function resolve(session: Session | null) {
      if (!session) {
        if (!cancelled) setState({ loading: false, session: null, userId: null, email: null, role: null });
        return;
      }
      const [{ data: isSuper }, { data: isStaff }] = await Promise.all([supabase.rpc("is_super_admin"), supabase.rpc("is_admin")]);
      const role: Role = isSuper === true ? "super_admin" : isStaff === true ? "agent" : "customer";
      if (!cancelled) setState({ loading: false, session, userId: session.user.id, email: session.user.email ?? null, role });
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
  const { loading, session, role } = useAuth();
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
    }
  }, [loading, session, permitted, role, allow, loginPath, pathname, router]);

  if (loading || !session || !permitted) return <>{fallback}</>;
  return <>{children}</>;
}
