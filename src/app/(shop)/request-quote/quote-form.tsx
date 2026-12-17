"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Turnstile, useCaptchaGate } from "@/components/portal/turnstile";
import { Alert, Field } from "@/components/portal/ui";
import { getService, ORGANISATION_TYPES, SERVICES } from "@/lib/services";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/site";

const MAX_FILE = 10 * 1024 * 1024;

export function QuoteForm() {
  const params = useSearchParams();
  const service = getService(params.get("service") ?? "");
  const product = (params.get("product") ?? "").slice(0, 120);
  const { captcha, setCaptcha, captchaReset, setCaptchaReset, waiting, setWaiting, formRef } = useCaptchaGate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    if (!value("organisation")) return setError("Enter your organisation or company name.");
    if (!value("contact_name")) return setError("Enter your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value("email"))) return setError("Enter a valid email address.");
    if (value("phone").replace(/\D/g, "").length < 7) return setError("Enter a phone number we can reach you on.");
    if (value("description").length < 10) return setError("Tell us a little more about the project.");
    const file = data.get("file");
    if (file instanceof File && file.size > MAX_FILE) return setError("The attached file is larger than 10 MB.");
    if (!captcha) { setWaiting(true); return; }

    setBusy(true);
    data.set("captcha", captcha);
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/submit-enquiry`, {
        method: "POST",
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
        body: data,
      });
      const json = (await res.json().catch(() => ({}))) as { reference?: string; error?: string };
      if (!res.ok || !json.reference) throw new Error(json.error || "We could not send your request. Please call or email us instead.");
      setReference(json.reference);
      window.scrollTo({ top: 0 });
    } catch (err) {
      // A network failure has no useful message of its own.
      setError(err instanceof TypeError ? "We could not reach the server. Check your connection and try again." : (err as Error).message);
      setCaptchaReset((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }

  if (reference) {
    return (
      <div className="mt-8 rounded-2xl border border-line bg-surface p-8" role="status">
        <p className="text-xl font-bold text-plum">Thank you. We have your request.</p>
        <p className="mt-2 text-muted">Your reference is <strong className="text-ink">{reference}</strong>. Quote it if you call or email us about this project.</p>
      </div>
    );
  }

  const optional = <span className="font-normal text-muted"> (optional)</span>;
  return (
    <form ref={formRef} onSubmit={submit} noValidate className="mt-8 space-y-5 rounded-2xl border border-line bg-surface p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Organisation or company name" htmlFor="q-org"><input id="q-org" name="organisation" className="field" maxLength={160} autoComplete="organization" required /></Field>
        <Field label="Your name" htmlFor="q-name"><input id="q-name" name="contact_name" className="field" maxLength={120} autoComplete="name" required /></Field>
        <Field label="Email address" htmlFor="q-email"><input id="q-email" name="email" type="email" className="field" maxLength={200} autoComplete="email" required /></Field>
        <Field label="Phone number" htmlFor="q-phone"><input id="q-phone" name="phone" type="tel" className="field" maxLength={30} autoComplete="tel" required /></Field>
      </div>
      <Field label="Project description" htmlFor="q-desc" hint={product ? undefined : "What you need, where it will be used, and anything we should know."}>
        <textarea id="q-desc" name="description" rows={5} className="field" maxLength={4000} required defaultValue={product ? `Bulk order enquiry: ${product}\n` : ""} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="q-type" className="label">Type of organisation{optional}</label>
          <select id="q-type" name="organisation_type" className="field" defaultValue="">
            <option value="">Choose one</option>
            {ORGANISATION_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="q-cat" className="label">Project category{optional}</label>
          <select id="q-cat" name="category" className="field" defaultValue={service?.name ?? ""} key={service?.slug ?? "none"}>
            <option value="">Choose one</option>
            {SERVICES.map((s) => <option key={s.slug}>{s.name}</option>)}
            <option>Several of these</option>
          </select>
        </div>
        <div>
          <label htmlFor="q-qty" className="label">Estimated quantity or scale{optional}</label>
          <input id="q-qty" name="quantity" className="field" maxLength={200} placeholder="e.g. 500 kits, 3 branches" />
        </div>
        <div>
          <label htmlFor="q-date" className="label">Expected delivery date{optional}</label>
          <input id="q-date" name="delivery_date" type="date" className="field" />
        </div>
        <div>
          <label htmlFor="q-budget" className="label">Estimated budget{optional}</label>
          <input id="q-budget" name="budget" className="field" maxLength={100} />
        </div>
        <div>
          <label htmlFor="q-file" className="label">Brief or reference file{optional}</label>
          <input id="q-file" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.xlsx,.pptx" className="field py-2 file:mr-3 file:rounded-full file:border-0 file:bg-plum-soft file:px-4 file:py-1.5 file:text-sm file:font-semibold file:text-plum" />
          <p className="mt-1 text-xs text-muted">PDF, image, Word, Excel or PowerPoint, up to 10 MB.</p>
        </div>
      </div>
      <Turnstile onToken={setCaptcha} resetSignal={captchaReset} />
      {error && <Alert>{error}</Alert>}
      <button type="submit" disabled={busy || waiting} className="btn-primary w-full">{busy ? "Sending…" : waiting ? "Verifying you're human…" : "Send request"}</button>
      <p className="text-xs text-muted">We use these details only to respond to your enquiry. See our <a href="/privacy" className="underline">privacy policy</a>.</p>
    </form>
  );
}
