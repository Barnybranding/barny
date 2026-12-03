"use client";
import { useEffect, useState } from "react";
import { getDashboard } from "@/lib/portal/api";
import { dateLabel, humanize, money } from "@/lib/portal/format";
import type { Dashboard } from "@/lib/portal/types";
import { RequireAuth } from "@/components/portal/auth-provider";
import { Alert, SkeletonRows } from "@/components/portal/ui";

function duration(seconds: number | null | undefined) {
  if (seconds == null) return "—";
  const m = Math.round(seconds / 60);
  if (m < 1) return "under 1 min";
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ${m % 60} min`;
  return `${Math.floor(h / 24)} d ${h % 24} h`;
}

function Tile({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "alert" }) {
  return (
    <div className={`card p-4 sm:p-5 ${tone === "alert" ? "border-red-200 bg-red-50" : ""}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold tracking-tight ${tone === "alert" ? "text-danger" : ""}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function Bars({ rows, format }: { rows: { label: string; value: number }[]; format: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0) return <p className="text-sm text-muted">Nothing to show yet.</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate text-muted">{r.label}</span>
          <span className="h-3 overflow-hidden rounded-full bg-page"><span className="block h-full rounded-full bg-plum" style={{ width: `${Math.max(3, (r.value / max) * 100)}%` }} /></span>
          <span className="font-semibold tabular-nums">{format(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}

function DashboardView() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<{ days: number; d: Dashboard } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getDashboard(days)
      .then((d) => { if (active) { setData({ days, d }); setError(null); } })
      .catch((e) => { if (active) setError(e.message || "We couldn't load the dashboard."); });
    return () => { active = false; };
  }, [days]);

  const d = data?.days === days ? data.d : null;
  const rate = d && d.quotes_sent > 0 ? Math.round((d.quotes_accepted / d.quotes_sent) * 100) : null;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-muted">How the business is doing. Times are Lagos time.</p>
        </div>
        <div role="group" aria-label="Period" className="flex gap-1 rounded-full bg-surface p-1 shadow-[var(--shadow-card)]">
          {[7, 30, 90].map((n) => (
            <button key={n} type="button" onClick={() => setDays(n)} aria-pressed={days === n} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${days === n ? "bg-plum text-white" : "text-muted hover:text-ink"}`}>
              {n} days
            </button>
          ))}
        </div>
      </div>

      {error && <div className="mt-5"><Alert>{error}</Alert></div>}
      {!d && !error && <div className="mt-6"><SkeletonRows rows={3} height="h-24" /></div>}

      {d && (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
            <Tile label="New requests" value={String(d.new_requests)} hint={`${d.requests_today} today`} />
            <Tile label="Waiting now" value={String(d.waiting)} hint={d.waiting > 0 ? `oldest ${duration(d.oldest_wait_seconds)}` : "all picked up"} tone={d.waiting > 0 ? "alert" : undefined} />
            <Tile label="First reply (typical)" value={duration(d.median_first_reply_seconds)} hint="from request to first agent message" />
            <Tile label="Quotes accepted" value={rate == null ? "—" : `${rate}%`} hint={`${d.quotes_accepted} of ${d.quotes_sent} sent`} />
            <Tile label="Payments confirmed" value={money(d.paid_revenue)} hint={`accepted quotes ${money(d.accepted_value)}`} />
            <Tile label="Overdue orders" value={String(d.overdue)} hint="past expected delivery" tone={d.overdue > 0 ? "alert" : undefined} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="card p-5 sm:p-6">
              <h2 className="text-lg font-bold">Payments confirmed, by week</h2>
              <p className="mb-4 text-xs text-muted">Counts payments confirmed through the site. Week starting Monday.</p>
              <Bars rows={d.weekly_revenue.map((w) => ({ label: dateLabel(w.week), value: Number(w.amount) }))} format={money} />
            </section>
            <section className="card p-5 sm:p-6">
              <h2 className="text-lg font-bold">Orders by stage</h2>
              <p className="mb-4 text-xs text-muted">Every order, not only this period.</p>
              <Bars rows={d.orders_by_status.map((s) => ({ label: humanize(s.status), value: s.count }))} format={(n) => String(n)} />
            </section>
          </div>

          <section className="card mt-6 overflow-hidden">
            <h2 className="p-5 pb-3 text-lg font-bold sm:px-6">Top products</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y border-line bg-page text-xs uppercase tracking-wide text-muted">
                  <tr><th className="px-5 py-3 sm:px-6">Product</th><th className="px-3 py-3 text-right">Orders</th><th className="px-3 py-3 text-right">Units</th><th className="px-5 py-3 text-right sm:px-6">Priced value</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {d.top_products.length === 0 ? <tr><td colSpan={4} className="px-6 py-6 text-center text-muted">No orders in this period.</td></tr> : d.top_products.map((p) => (
                    <tr key={p.name}><td className="px-5 py-3 font-medium sm:px-6">{p.name}</td><td className="px-3 py-3 text-right">{p.orders}</td><td className="px-3 py-3 text-right">{Number(p.quantity).toLocaleString("en-NG")}</td><td className="px-5 py-3 text-right sm:px-6">{money(Number(p.value))}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card mt-6 overflow-hidden">
            <h2 className="p-5 pb-3 text-lg font-bold sm:px-6">Team performance</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y border-line bg-page text-xs uppercase tracking-wide text-muted">
                  <tr><th className="px-5 py-3 sm:px-6">Who</th><th className="px-3 py-3 text-right">Claimed</th><th className="px-3 py-3 text-right">Quotes sent</th><th className="px-3 py-3 text-right">Accepted</th><th className="px-3 py-3 text-right">First reply</th><th className="px-5 py-3 text-right sm:px-6">Payments confirmed</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {d.staff.map((s) => (
                    <tr key={s.name + s.role}>
                      <td className="px-5 py-3 font-medium sm:px-6">{s.name} <span className="text-xs font-normal text-muted">{s.role === "super_admin" ? "Admin" : "Agent"}</span></td>
                      <td className="px-3 py-3 text-right">{s.claimed}</td><td className="px-3 py-3 text-right">{s.quotes_sent}</td><td className="px-3 py-3 text-right">{s.quotes_accepted}</td>
                      <td className="px-3 py-3 text-right">{duration(s.median_reply_seconds)}</td><td className="px-5 py-3 text-right sm:px-6">{money(Number(s.revenue))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <RequireAuth allow="super_admin" loginPath="/admin/login" fallback={<SkeletonRows rows={3} />}>
      <DashboardView />
    </RequireAuth>
  );
}
