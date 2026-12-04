"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { friendlyAuthError, sendPasswordReset, updatePassword, validEmail, validPassword } from "@/lib/portal/auth";
import { useAuth } from "@/components/portal/auth-provider";
import { AuthCard, PasswordInput } from "@/components/portal/auth-card";
import { Turnstile, useCaptchaGate } from "@/components/portal/turnstile";
import { Alert, SkeletonRows } from "@/components/portal/ui";

export function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const updateMode = params.get("mode") === "update";
  const invited = params.has("invited");
  const { loading, session } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const { captcha, setCaptcha, captchaReset, setCaptchaReset, waiting, setWaiting, formRef } = useCaptchaGate();

  async function request(e: React.FormEvent) {
    e.preventDefault();
    if (!validEmail(email.trim())) return setError("Enter a valid email address.");
    if (!captcha) { setWaiting(true); return; }
    setBusy(true);
    setError(null);
    try {
      await sendPasswordReset(email.trim(), captcha ?? undefined);
      setSent(true);
    } catch (err) {
      setError(friendlyAuthError(err));
      setCaptchaReset((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }

  async function update(e: React.FormEvent) {
    e.preventDefault();
    if (!validPassword(password)) return setError("Use at least 8 characters, including a letter and a number.");
    setBusy(true);
    setError(null);
    try {
      await updatePassword(password);
      router.replace(invited ? "/admin" : "/account/login?reset=1");
    } catch (err) {
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  }

  if (updateMode) {
    return (
      <AuthCard
        title={invited ? "Set your password" : "Choose a new password"}
        intro={invited ? "Welcome to the Barny Branding team. Choose a password to finish setting up your staff account." : "Set a password you haven't used elsewhere."}
      >
        {loading ? (
          <SkeletonRows rows={2} height="h-12" />
        ) : !session ? (
          <div className="space-y-4">
            <Alert>This link has expired or was already used.</Alert>
            <Link href="/account/reset-password" className="btn-primary w-full">Request a new link</Link>
          </div>
        ) : (
          <form onSubmit={update} className="space-y-4" noValidate>
            {error && <Alert>{error}</Alert>}
            <PasswordInput id="new-password" label="New password" value={password} onChange={setPassword} autoComplete="new-password" hint="At least 8 characters, with a letter and a number." />
            <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? "Saving…" : invited ? "Save and continue" : "Save password"}</button>
          </form>
        )}
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Reset your password"
      intro="Enter your email and we'll send you a secure link."
      footer={<Link href="/account/login" className="font-semibold text-plum hover:underline">Back to sign in</Link>}
    >
      {sent ? (
        <Alert tone="success">If an account exists for that address, a reset link is on its way. Check your inbox and spam folder.</Alert>
      ) : (
        <form ref={formRef} onSubmit={request} className="space-y-4" noValidate>
          {error && <Alert>{error}</Alert>}
          <div>
            <label htmlFor="reset-email" className="label">Email address</label>
            <input id="reset-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="field" />
          </div>
          <Turnstile onToken={setCaptcha} resetSignal={captchaReset} />
          <button type="submit" disabled={busy || waiting} className="btn-primary w-full">{busy ? "Sending…" : waiting ? "Verifying you're human…" : "Send reset link"}</button>
        </form>
      )}
    </AuthCard>
  );
}
