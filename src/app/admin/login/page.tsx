"use client";
import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getSupabase } from "@/lib/supabase-browser";
import { friendlyAuthError, safeReturn, signIn, signOut, validEmail } from "@/lib/portal/auth";
import { useAuth } from "@/components/portal/auth-provider";
import { PasswordInput } from "@/components/portal/auth-card";
import { Alert } from "@/components/portal/ui";

function StaffLoginForm() {
  const router = useRouter();
  const returnTo = useSearchParams().get("returnTo");
  const { loading, session, role } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && session && (role === "agent" || role === "super_admin")) router.replace(safeReturn(returnTo, "/admin"));
  }, [loading, session, role, returnTo, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validEmail(email.trim())) return setError("Enter a valid email address.");
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
      const { data: isStaff } = await getSupabase().rpc("is_admin");
      if (isStaff !== true) {
        await signOut();
        setError("This sign-in is for Barny staff. Customers can sign in from the account page.");
        setBusy(false);
        return;
      }
      router.replace(safeReturn(returnTo, "/admin"));
    } catch (err) {
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-plum px-4 py-10">
      <section className="w-full max-w-md rounded-[var(--radius-card)] bg-surface p-6 shadow-[0_30px_80px_rgb(0_0_0/0.35)] sm:p-8">
        <Image src="/images/logo.jpg" alt="Barny Branding Co." width={682} height={262} className="h-10 w-auto" />
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight">Staff sign in</h1>
        <p className="mt-1 text-sm text-muted">For agents and administrators only.</p>
        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          {error && <Alert>{error}</Alert>}
          <div>
            <label htmlFor="staff-email" className="label">Email address</label>
            <input id="staff-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="field" />
          </div>
          <PasswordInput id="staff-password" value={password} onChange={setPassword} autoComplete="current-password" />
          <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? "Signing in…" : "Sign in"}</button>
        </form>
        <p className="mt-5 text-center text-sm text-muted">
          Customer? <Link href="/account/login" className="font-semibold text-plum underline">Sign in here</Link> instead.
        </p>
        <div className="mt-6 flex justify-between border-t border-line pt-4 text-sm">
          <Link href="/account/reset-password" className="text-muted hover:underline">Forgot password?</Link>
          <Link href="/" className="font-semibold text-plum hover:underline">Back to the store</Link>
        </div>
      </section>
    </main>
  );
}

export default function StaffLoginPage() {
  return (
    <Suspense>
      <StaffLoginForm />
    </Suspense>
  );
}
