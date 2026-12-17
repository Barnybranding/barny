"use client";
import { useCallback, useEffect, useState } from "react";
import { Alert, EmptyState, SkeletonRows } from "@/components/portal/ui";
import { useAuth } from "@/components/portal/auth-provider";
import {
  claimEnquiry, enquiryFileUrl, listAssignableStaff, listEnquiries, subscribeNotifications, updateEnquiry, type Enquiry,
} from "@/lib/portal/api";
import { dateTimeLabel, humanize } from "@/lib/portal/format";

const STATUSES: Enquiry["status"][] = ["new", "in_progress", "quoted", "won", "closed"];
type Staff = Awaited<ReturnType<typeof listAssignableStaff>>;

function Details({ item, staff, isSuper, onChanged }: { item: Enquiry; staff: Staff; isSuper: boolean; onChanged: () => void }) {
  const [notes, setNotes] = useState(item.staff_notes);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try { await action(); onChanged(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  const facts = [
    ["Organisation type", item.organisation_type],
    ["Category", item.category],
    ["Quantity or scale", item.quantity],
    ["Needed by", item.delivery_date],
    ["Budget", item.budget],
  ].filter((f): f is [string, string] => Boolean(f[1]));
  const digits = item.phone.replace(/\D/g, "").replace(/^0/, "234");

  return (
    <div className="space-y-5 border-t border-line px-4 py-4 sm:px-5">
      <div className="flex flex-wrap gap-2">
        <a href={`mailto:${item.email}?subject=${encodeURIComponent(`Your quote request ${item.reference}`)}`} className="btn-secondary px-4 py-2">Email {item.email}</a>
        <a href={`tel:${item.phone}`} className="btn-secondary px-4 py-2">Call {item.phone}</a>
        <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" className="btn-secondary px-4 py-2">WhatsApp</a>
        {item.attachment_path && (
          <button type="button" disabled={busy} className="btn-secondary px-4 py-2" onClick={() => run(async () => { location.assign(await enquiryFileUrl(item.attachment_path!, item.attachment_name ?? "attachment")); })}>
            Download {item.attachment_name}
          </button>
        )}
      </div>
      <p className="whitespace-pre-wrap text-sm leading-relaxed">{item.description}</p>
      {facts.length > 0 && (
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          {facts.map(([label, value]) => (
            <div key={label}><dt className="text-xs font-semibold text-muted">{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      )}

      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor={`st-${item.id}`} className="label">Status</label>
          <select id={`st-${item.id}`} className="field py-2" value={item.status} disabled={busy} onChange={(e) => run(() => updateEnquiry(item.id, { status: e.target.value as Enquiry["status"] }))}>
            {STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
          </select>
        </div>
        {isSuper ? (
          <div>
            <label htmlFor={`as-${item.id}`} className="label">Handled by</label>
            <select id={`as-${item.id}`} className="field py-2" value={item.assigned_to ?? ""} disabled={busy} onChange={(e) => run(() => updateEnquiry(item.id, { assigned_to: e.target.value || null }))}>
              <option value="">Nobody yet</option>
              {staff.map((s) => <option key={s.user_id} value={s.user_id}>{s.display_name || s.email}</option>)}
            </select>
          </div>
        ) : item.assigned_to === null ? (
          <button type="button" disabled={busy} className="btn-primary" onClick={() => run(() => claimEnquiry(item.id))}>Claim this enquiry</button>
        ) : (
          <button type="button" disabled={busy} className="btn-secondary" onClick={() => run(() => updateEnquiry(item.id, { assigned_to: null }))}>Release</button>
        )}
      </div>

      <div>
        <label htmlFor={`no-${item.id}`} className="label">Staff notes <span className="font-normal text-muted">(the sender never sees these)</span></label>
        <textarea id={`no-${item.id}`} rows={3} maxLength={4000} className="field" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button type="button" disabled={busy || notes === item.staff_notes} className="btn-secondary mt-2 px-4 py-2" onClick={() => run(() => updateEnquiry(item.id, { staff_notes: notes }))}>Save notes</button>
      </div>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}

export default function EnquiriesPage() {
  const { role, userId } = useAuth();
  const isSuper = role === "super_admin";
  const [items, setItems] = useState<Enquiry[] | null>(null);
  const [staff, setStaff] = useState<Staff>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    listEnquiries()
      .then((rows) => { setItems(rows); setError(null); })
      .catch(() => setError("We couldn't load the enquiries."));
  }, []);

  useEffect(() => {
    load();
    if (!userId) return;
    return subscribeNotifications(userId, load);
  }, [userId, load]);
  useEffect(() => { if (isSuper) listAssignableStaff().then(setStaff).catch(() => {}); }, [isSuper]);

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-extrabold tracking-tight">Corporate enquiries</h1>
      <p className="mt-1 text-sm text-muted">Requests sent from the website&apos;s corporate quote form. These senders may not have an account, so reply by phone, email or WhatsApp.</p>
      {error && <div className="mt-5"><Alert>{error}</Alert></div>}
      <div className="mt-5">
        {items === null && !error ? <SkeletonRows rows={4} height="h-16" /> : items?.length === 0 ? (
          <EmptyState title="No enquiries yet"><p>New requests will appear here.</p></EmptyState>
        ) : (
          <ul className="space-y-3">
            {items?.map((item) => (
              <li key={item.id} className="card overflow-hidden">
                <button type="button" aria-expanded={open === item.id} onClick={() => setOpen(open === item.id ? null : item.id)} className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-4 text-left hover:bg-page sm:px-5">
                  <span className="min-w-0">
                    <span className="block font-bold">{item.organisation}</span>
                    <span className="block text-xs text-muted">{item.reference} · {item.contact_name} · {dateTimeLabel(item.created_at)}</span>
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === "new" ? "bg-brand-soft text-brand-strong" : "bg-plum-soft text-plum"}`}>{humanize(item.status)}</span>
                </button>
                {open === item.id && <Details key={item.id} item={item} staff={staff} isSuper={isSuper} onChanged={load} />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
