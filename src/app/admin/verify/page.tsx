"use client";
import Image from "next/image";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getSupabase } from "@/lib/supabase-browser";
import { leaveAfterSignOut, safeReturn, signOut } from "@/lib/portal/auth";
import { useAuth } from "@/components/portal/auth-provider";
import { Alert } from "@/components/portal/ui";

type Enrolment = { factorId: string; qr: string; secret: string };

function VerifyForm() {
  const router = useRouter();
  const returnTo = useSearchParams().get("returnTo");
  const { loading, session, role, mfa } = useAuth();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enrolment, setEnrolment] = useState<Enrolment | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!session || role === "customer") router.replace("/admin/login");
    else if (mfa === "ok") router.replace(safeReturn(returnTo, "/admin"));
  }, [loading, session, role, mfa, returnTo, router]);

  // Work out which step this person is on.
  const prepare = useCallback(async () => {
    const auth = getSupabase().auth;
    const { data, error: listError } = await auth.mfa.listFactors();
    if (listError) return setError("We couldn't start verification. Please try again.");
    const verified = data.totp.find((f) => f.status === "verified");
    if (verified) { setFactorId(verified.id); return; }
    // Clear half-finished set-ups from an earlier attempt, then start fresh.
    for (const f of data.all.filter((x) => x.status !== "verified")) await auth.mfa.unenroll({ factorId: f.id });
    const { data: created, error: enrollError } = await auth.mfa.enroll({ factorType: "totp", friendlyName: `Barny ${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 6)}` });
    if (enrollError || !created) return setError(enrollError?.message || "We couldn't start set-up. Please try again.");
    setEnrolment({ factorId: created.id, qr: created.totp.qr_code, secret: created.totp.secret });
  }, []);

  useEffect(() => {
    if (loading || !session || role === "customer" || mfa === "ok" || mfa === "na") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void prepare();
  }, [loading, session, role, mfa, prepare]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const id = enrolment?.factorId ?? factorId;
    if (!id) return;
    if (!/^\d{6}$/.test(code.trim())) return setError("Enter the 6-digit code from your authenticator app.");
    setBusy(true);
    setError(null);
    const { error: verifyError } = await getSupabase().auth.mfa.challengeAndVerify({ factorId: id, code: code.trim() });
    if (verifyError) {
      setError(/invalid|expired/i.test(verifyError.message) ? "That code didn't work. Wait for a fresh one and try again." : verifyError.message);
      setCode("");
      setBusy(false);
      return;
    }
    // Reload so every screen starts from the verified session.
    window.location.replace(safeReturn(returnTo, "/admin"));
  }

  const ready = Boolean(enrolment || factorId);

  return (
    <main className="grid min-h-dvh place-items-center bg-plum px-4 py-10">
      <section className="w-full max-w-md rounded-[var(--radius-card)] bg-surface p-6 shadow-[0_30px_80px_rgb(0_0_0/0.35)] sm:p-8">
        <Image src="/images/logo.jpg" alt="Barny Branding Co." width={682} height={262} className="h-10 w-auto" />
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight">{enrolment ? "Set up two-step verification" : "Enter your code"}</h1>
        <p className="mt-1 text-sm text-muted">
          {enrolment
            ? "Staff accounts need a second step. It takes a minute and protects the business."
            : "Open your authenticator app and enter the 6-digit code for Barny."}
        </p>

        {error && <div className="mt-4"><Alert>{error}</Alert></div>}

        {!ready && !error && <p className="mt-6 text-sm text-muted">Getting things ready…</p>}

        {enrolment && (
          <ol className="mt-5 space-y-4 text-sm">
            <li>
              <p className="font-semibold">1. Install an authenticator app</p>
              <p className="text-muted">Google Authenticator, Microsoft Authenticator or Authy — any of them works.</p>
            </li>
            <li>
              <p className="font-semibold">2. Scan this code with the app</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={enrolment.qr} alt="QR code for your authenticator app" className="mx-auto mt-2 size-44 rounded-lg border border-line p-2" />
              <details className="mt-2 text-muted">
                <summary className="cursor-pointer font-semibold text-plum">Can&apos;t scan? Enter the key instead</summary>
                <p className="mt-2 break-all rounded-lg bg-page p-3 font-mono text-xs text-ink">{enrolment.secret}</p>
              </details>
            </li>
            <li><p className="font-semibold">3. Enter the 6-digit code it shows</p></li>
          </ol>
        )}

        {ready && (
          <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
            <div>
              <label htmlFor="mfa-code" className="label">6-digit code</label>
              <input
                id="mfa-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className="field text-center text-xl tracking-[0.4em]"
                autoFocus
              />
            </div>
            <button type="submit" disabled={busy || code.length !== 6} className="btn-primary w-full">{busy ? "Checking…" : enrolment ? "Turn on and continue" : "Verify and continue"}</button>
          </form>
        )}

        <div className="mt-6 flex justify-between border-t border-line pt-4 text-sm">
          <button type="button" onClick={async () => { await signOut(); leaveAfterSignOut("/admin/login"); }} className="text-muted hover:underline">Sign out</button>
          {!enrolment && ready && <span className="text-muted">Lost your phone? Ask a super admin to reset it.</span>}
        </div>
      </section>
    </main>
  );
}

export default function VerifyPage() {
  return (
    <Suspense>
      <VerifyForm />
    </Suspense>
  );
}
