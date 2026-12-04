"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getSupabase } from "@/lib/supabase-browser";
import { friendlyAuthError, safeReturn, signIn, validEmail } from "@/lib/portal/auth";
import { useAuth } from "@/components/portal/auth-provider";
import { AuthCard, PasswordInput } from "@/components/portal/auth-card";
import { Turnstile, useCaptchaGate } from "@/components/portal/turnstile";
import { GoogleButton } from "@/components/portal/google-button";
import { ADMIN_URL } from "@/lib/site";
import { Alert } from "@/components/portal/ui";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { loading, session, role } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const { captcha, setCaptcha, captchaReset, setCaptchaReset, waiting, setWaiting, formRef } = useCaptchaGate();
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
    if (loading || !session || !role) return;
    // Staff use their own sign-in on their own address.
    if (role === "customer") router.replace(safeReturn(returnTo, "/account"));
    else window.location.replace(`${ADMIN_URL}/admin`);
  }, [loading, session, role, returnTo, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validEmail(email.trim())) return setError("Enter a valid email address.");
    if (!captcha) { setWaiting(true); return; }
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim(), password, captcha ?? undefined);
      const { data: staffRole } = await getSupabase().rpc("staff_role");
      if (staffRole) window.location.replace(`${ADMIN_URL}/admin`);
      else router.replace(safeReturn(returnTo, "/account"));
    } catch (err) {
      setError(friendlyAuthError(err));
      setCaptchaReset((n) => n + 1);
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Sign in"
      intro="Follow your orders, chat with our team and approve quotes."
      footer={<><Link href="/account/register" className="font-semibold text-plum hover:underline">Create an account</Link><Link href="/account/reset-password" className="text-muted hover:underline">Forgot password?</Link></>}
    >
      <div className="space-y-4">
        {notice && <Alert tone="success">{notice}</Alert>}
        {error && <Alert>{error}</Alert>}
        <GoogleButton returnTo={returnTo} onError={setError} />
      </div>
      <form ref={formRef} onSubmit={submit} className="mt-4 space-y-4" noValidate>
        <div>
          <label htmlFor="email" className="label">Email address</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="field" />
        </div>
        <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" />
        <Turnstile onToken={setCaptcha} resetSignal={captchaReset} />
        <button type="submit" disabled={busy || waiting} className="btn-primary w-full">{busy ? "Signing in…" : waiting ? "Verifying you're human…" : "Sign in"}</button>
      </form>
    </AuthCard>
  );
}
