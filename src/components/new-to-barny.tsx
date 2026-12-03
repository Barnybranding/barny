"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase-browser";

// Shown only to visitors who aren't signed in; renders nothing until we know.
export function NewToBarny() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);

  if (signedIn !== false) return null;
  return (
    <section className="container-page mt-6" aria-label="Create an account">
      <div className="flex flex-col items-start justify-between gap-4 rounded-[var(--radius-card)] bg-plum-soft p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="font-bold">New to Barny?</p>
          <p className="mt-1 text-sm text-muted">Create an account to send quote requests, chat with our team and follow every order.</p>
        </div>
        <div className="flex shrink-0 gap-3">
          <Link href="/account/register" className="btn-primary">Create account</Link>
          <Link href="/account/login" className="btn-secondary">Sign in</Link>
        </div>
      </div>
    </section>
  );
}
