"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getSupabase } from "@/lib/supabase-browser";
import { friendlyAuthError, safeReturn, signIn, validEmail } from "@/lib/portal/auth";
import { useAuth } from "@/components/portal/auth-provider";
import { AuthCard, PasswordInput } from "@/components/portal/auth-card";
import { Alert } from "@/components/portal/ui";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { loading, session, role } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const returnTo = params.get("returnTo");
  const notice = params.has("verified")
    ? "Email confirmed. You can now sign in."
    : params.has("registered")
      ? "Account created. Please confirm your email, then sign in."
      : params.has("reset")
        ? "Password updated. Sign in with your new password."
        : null;

  useEffect(() => {
    if (!loading && session && role) router.replace(role === "customer" ? safeReturn(returnTo, "/account") : "/admin");
  }, [loading, session, role, returnTo, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validEmail(email.trim())) return setError("Enter a valid email address.");
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
      const { data: isStaff } = await getSupabase().rpc("is_admin");
      router.replace(isStaff === true ? "/admin" : safeReturn(returnTo, "/account"));
    } catch (err) {
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Sign in"
      intro="Follow your orders, chat with our team and approve quotes."
      footer={<><Link href="/account/register" className="font-semibold text-plum hover:underline">Create an account</Link><Link href="/account/reset-password" className="text-muted hover:underline">Forgot password?</Link></>}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {notice && <Alert tone="success">{notice}</Alert>}
        {error && <Alert>{error}</Alert>}
        <div>
          <label htmlFor="email" className="label">Email address</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="field" />
        </div>
        <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" />
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="mt-5 text-center text-sm text-muted">
        Staff member? <Link href="/admin/login" className="font-semibold text-plum underline">Sign in here</Link> instead.
      </p>
    </AuthCard>
  );
}
