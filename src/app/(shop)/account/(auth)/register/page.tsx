"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { friendlyAuthError, signUp, validEmail, validPassword, validPhone } from "@/lib/portal/auth";
import { AuthCard, PasswordInput } from "@/components/portal/auth-card";
import { Turnstile, useCaptchaGate } from "@/components/portal/turnstile";
import { GoogleButton } from "@/components/portal/google-button";
import { Alert } from "@/components/portal/ui";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", companyName: "", password: "" });
  const [busy, setBusy] = useState(false);
  const { captcha, setCaptcha, captchaReset, setCaptchaReset, waiting, setWaiting, formRef } = useCaptchaGate();
  const [error, setError] = useState<string | null>(null);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { fullName, email, phone, companyName, password } = form;
    if (fullName.trim().length < 2) return setError("Enter your full name.");
    if (!validEmail(email.trim())) return setError("Enter a valid email address.");
    if (phone.trim() && !validPhone(phone.trim())) return setError("Enter a valid phone number, or leave it blank.");
    if (!validPassword(password)) return setError("Use at least 8 characters, including a letter and a number.");
    if (!captcha) { setWaiting(true); return; }
    setBusy(true);
    setError(null);
    try {
      const data = await signUp({ email: email.trim(), password, fullName: fullName.trim(), phone: phone.trim(), companyName: companyName.trim(), captchaToken: captcha ?? undefined });
      router.replace(data.session ? "/account" : "/account/login?registered=1");
    } catch (err) {
      setError(friendlyAuthError(err));
      setCaptchaReset((n) => n + 1);
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Create your account"
      intro="Track orders and chat with our team about your quote."
      footer={<span className="text-muted">Already registered? <Link href="/account/login" className="font-semibold text-plum hover:underline">Sign in</Link></span>}
    >
      <div className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <GoogleButton returnTo={null} onError={setError} />
      </div>
      <form ref={formRef} onSubmit={submit} className="mt-4 space-y-4" noValidate>
        <div>
          <label htmlFor="fullName" className="label">Full name</label>
          <input id="fullName" autoComplete="name" value={form.fullName} onChange={set("fullName")} required className="field" />
        </div>
        <div>
          <label htmlFor="email" className="label">Email address</label>
          <input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} required className="field" />
        </div>
        <PasswordInput id="password" value={form.password} onChange={(v) => setForm((f) => ({ ...f, password: v }))} autoComplete="new-password" hint="At least 8 characters, with a letter and a number." />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="phone" className="label">Phone <span className="font-normal text-muted">(optional)</span></label>
            <input id="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} className="field" placeholder="0815 000 0000" />
          </div>
          <div>
            <label htmlFor="company" className="label">Organisation <span className="font-normal text-muted">(optional)</span></label>
            <input id="company" autoComplete="organization" value={form.companyName} onChange={set("companyName")} className="field" />
          </div>
        </div>
        <p className="text-xs text-muted">By creating an account you agree to our <Link href="/terms" className="font-semibold text-plum underline">Terms of Service</Link> and <Link href="/privacy" className="font-semibold text-plum underline">Privacy Policy</Link>.</p>
        <Turnstile onToken={setCaptcha} resetSignal={captchaReset} />
        <button type="submit" disabled={busy || waiting} className="btn-primary w-full">{busy ? "Creating account…" : waiting ? "Verifying you're human…" : "Create account"}</button>
      </form>
    </AuthCard>
  );
}
