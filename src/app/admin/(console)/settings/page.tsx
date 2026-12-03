"use client";
import { useEffect, useState } from "react";
import { getPaymentSettings, savePaymentSettings } from "@/lib/portal/api";
import { RequireAuth } from "@/components/portal/auth-provider";
import { Alert, SkeletonRows } from "@/components/portal/ui";

function SettingsForm() {
  const [form, setForm] = useState<{ bank_name: string; account_name: string; account_number: string; instructions: string } | null>(null);
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getPaymentSettings()
      .then((s) => setForm({ bank_name: s?.bank_name ?? "", account_name: s?.account_name ?? "", account_number: s?.account_number ?? "", instructions: s?.instructions ?? "" }))
      .catch((e) => setNotice({ tone: "error", text: e.message || "We couldn't load the settings." }));
  }, []);

  const set = (k: keyof NonNullable<typeof form>) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => (f ? { ...f, [k]: e.target.value } : f));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (!/^\d{6,20}$/.test(form.account_number.replace(/\s/g, ""))) return setNotice({ tone: "error", text: "The account number should be digits only." });
    setBusy(true);
    setNotice(null);
    try {
      await savePaymentSettings(form);
      setNotice({ tone: "success", text: "Saved. Customers see these details when they pay." });
    } catch (err) {
      setNotice({ tone: "error", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-extrabold tracking-tight">Payment settings</h1>
      <p className="mt-1 text-sm text-muted">The account customers pay into by bank transfer. They only see it inside their own order, once the price is final.</p>
      {notice && <div className="mt-5"><Alert tone={notice.tone}>{notice.text}</Alert></div>}
      {!form ? (
        !notice && <div className="mt-6"><SkeletonRows rows={3} height="h-14" /></div>
      ) : (
        <form onSubmit={save} className="card mt-6 space-y-4 p-5 sm:p-6" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="bank" className="label">Bank</label><input id="bank" value={form.bank_name} onChange={set("bank_name")} className="field" /></div>
            <div><label htmlFor="acc-number" className="label">Account number</label><input id="acc-number" inputMode="numeric" value={form.account_number} onChange={set("account_number")} className="field" /></div>
          </div>
          <div><label htmlFor="acc-name" className="label">Account name</label><input id="acc-name" value={form.account_name} onChange={set("account_name")} className="field" /></div>
          <div><label htmlFor="instr" className="label">Note to customers <span className="font-normal text-muted">(optional)</span></label><textarea id="instr" rows={3} maxLength={500} value={form.instructions} onChange={set("instructions")} className="field" /></div>
          <button type="submit" disabled={busy} className="btn-primary">{busy ? "Saving…" : "Save changes"}</button>
        </form>
      )}
    </div>
  );
}

export default function SettingsPage() {
  return (
    <RequireAuth allow="super_admin" loginPath="/admin/login" fallback={<SkeletonRows rows={3} />}>
      <SettingsForm />
    </RequireAuth>
  );
}
