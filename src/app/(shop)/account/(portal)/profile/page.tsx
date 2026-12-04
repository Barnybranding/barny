"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getMyProfile, updateMyProfile } from "@/lib/portal/api";
import { validPhone } from "@/lib/portal/auth";
import { Alert, SkeletonRows } from "@/components/portal/ui";

export default function ProfilePage() {
  const [form, setForm] = useState<{ full_name: string; phone: string; company_name: string; address: string } | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  useEffect(() => {
    getMyProfile()
      .then((p) => {
        if (!p) return setMessage({ tone: "error", text: "We couldn't find your profile." });
        setEmail(p.email);
        setForm({ full_name: p.full_name ?? "", phone: p.phone ?? "", company_name: p.company_name ?? "", address: p.address ?? "" });
      })
      .catch((e) => setMessage({ tone: "error", text: e.message || "We couldn't load your profile." }));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (form.full_name.trim().length < 2) return setMessage({ tone: "error", text: "Enter your full name." });
    if (form.phone.trim() && !validPhone(form.phone.trim())) return setMessage({ tone: "error", text: "Enter a valid phone number, or leave it blank." });
    setBusy(true);
    setMessage(null);
    try {
      await updateMyProfile({ full_name: form.full_name.trim(), phone: form.phone.trim(), company_name: form.company_name.trim(), address: form.address });
      setMessage({ tone: "success", text: "Profile saved." });
    } catch (err) {
      setMessage({ tone: "error", text: (err as Error).message || "We couldn't save your profile." });
    } finally {
      setBusy(false);
    }
  }

  const set = (k: "full_name" | "phone" | "company_name" | "address") => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => (f ? { ...f, [k]: e.target.value } : f));

  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-extrabold tracking-tight">My account</h1>
      <p className="mt-1 text-muted">Your details, used on quotes and deliveries.</p>
      <div className="mt-8">
        {!form ? (
          message ? <Alert>{message.text}</Alert> : <SkeletonRows rows={3} height="h-14" />
        ) : (
          <form onSubmit={save} className="card space-y-4 p-6" noValidate>
            {message && <Alert tone={message.tone}>{message.text}</Alert>}
            <div>
              <label htmlFor="p-email" className="label">Email</label>
              <input id="p-email" value={email} disabled className="field bg-page text-muted" />
              <p className="mt-1 text-xs text-muted">Your sign-in email can&apos;t be changed here.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="p-name" className="label">Full name</label>
                <input id="p-name" value={form.full_name} onChange={set("full_name")} required className="field" />
              </div>
              <div>
                <label htmlFor="p-phone" className="label">Phone</label>
                <input id="p-phone" type="tel" value={form.phone} onChange={set("phone")} className="field" />
              </div>
            </div>
            <div>
              <label htmlFor="p-company" className="label">Organisation</label>
              <input id="p-company" value={form.company_name} onChange={set("company_name")} className="field" />
            </div>
            <p className="rounded-xl bg-page p-3 text-sm text-muted">
              Delivery addresses now live in your <Link href="/account/addresses" className="font-semibold text-plum underline">address book</Link>, where you can save several and choose one when you order.
            </p>
            <button type="submit" disabled={busy} className="btn-primary">{busy ? "Saving…" : "Save changes"}</button>
          </form>
        )}
      </div>
    </div>
  );
}
