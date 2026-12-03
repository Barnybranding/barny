"use client";
import { getSupabase } from "@/lib/supabase-browser";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/site";

const db = () => getSupabase();

export async function signIn(email: string, password: string, captchaToken?: string) {
  const { error } = await db().auth.signInWithPassword({ email, password, options: { captchaToken } });
  if (error) throw error;
}

export async function signUp(input: { email: string; password: string; fullName: string; phone: string; companyName: string; captchaToken?: string }) {
  const { data, error } = await db().auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { full_name: input.fullName, phone: input.phone, company_name: input.companyName, address: "" },
      emailRedirectTo: `${location.origin}/account/login?verified=1`,
      captchaToken: input.captchaToken,
    },
  });
  if (error) throw error;
  return data;
}

// Whether Google sign-in has been switched on for this project (public setting).
export async function googleEnabled(): Promise<boolean> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_ANON_KEY } });
    const json = await res.json();
    return json?.external?.google === true;
  } catch {
    return false;
  }
}

// Sends the visitor to Google; they come back to the sign-in page, which then
// forwards them to where they were going.
export async function signInWithGoogle(returnTo: string | null) {
  const back = `${location.origin}/account/login${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`;
  const { error } = await db().auth.signInWithOAuth({ provider: "google", options: { redirectTo: back } });
  if (error) throw error;
}

export async function signOut() {
  const { error } = await db().auth.signOut();
  if (error) throw error;
}

export async function sendPasswordReset(email: string, captchaToken?: string) {
  const { error } = await db().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/account/reset-password?mode=update`, captchaToken });
  if (error) throw error;
}

export async function updatePassword(password: string) {
  const { error } = await db().auth.updateUser({ password });
  if (error) throw error;
}

export function friendlyAuthError(error: unknown) {
  const raw = String((error as { message?: string })?.message ?? "").toLowerCase();
  if (raw.includes("invalid login credentials")) return "The email address or password is incorrect.";
  if (raw.includes("email not confirmed")) return "Please confirm your email address before signing in.";
  if (raw.includes("already registered") || raw.includes("already been registered")) return "We couldn't create an account with those details. If you already have an account, sign in or reset your password.";
  if (raw.includes("password should be") || raw.includes("weak password") || raw.includes("at least")) return "Choose a stronger password: at least 8 characters with letters and numbers.";
  if (raw.includes("captcha")) return "The security check didn't pass. Please try again.";
  if (raw.includes("rate limit")) return "Too many attempts. Please wait a few minutes and try again.";
  if (raw.includes("network") || raw.includes("fetch")) return "We couldn't reach the account service. Check your connection and try again.";
  return (error as { message?: string })?.message || "Something went wrong. Please try again.";
}

export const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const validPhone = (v: string) => /^[+\d][\d\s()-]{7,19}$/.test(v);
export const validPassword = (v: string) => v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v);

// Only follow redirects that stay on this site.
export function safeReturn(requested: string | null, fallback: string) {
  if (!requested) return fallback;
  try {
    const url = new URL(requested, location.href);
    if (url.origin !== location.origin) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}

// Full-page navigation after sign-out: the route guards would otherwise race a client-side redirect.
export function leaveAfterSignOut(path: string) {
  window.location.replace(path);
}
