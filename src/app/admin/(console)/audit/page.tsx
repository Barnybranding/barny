"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { listAudit } from "@/lib/portal/api";
import { dateTimeLabel } from "@/lib/portal/format";
import type { AuditEntry } from "@/lib/portal/types";
import { RequireAuth } from "@/components/portal/auth-provider";
import { Alert, EmptyState, SkeletonRows } from "@/components/portal/ui";

function AuditView() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<{ q: string; items: AuditEntry[]; more: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => { const t = setTimeout(() => setQuery(search.trim()), 350); return () => clearTimeout(t); }, [search]);

  useEffect(() => {
    let active = true;
    listAudit(query)
      .then((items) => { if (active) { setRows({ q: query, items, more: items.length === 100 }); setError(null); } })
      .catch((e) => { if (active) setError(e.message || "We couldn't load the audit log."); });
    return () => { active = false; };
  }, [query]);

  async function more() {
    if (!rows) return;
    setLoadingMore(true);
    try {
      const next = await listAudit(query, rows.items[rows.items.length - 1].id);
      setRows({ q: query, items: [...rows.items, ...next], more: next.length === 100 });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoadingMore(false);
    }
  }

  const current = rows?.q === query ? rows : null;
  const tone = (k: string) => (k === "Customer" ? "bg-page text-muted" : k === "Admin" ? "bg-plum text-white" : k === "Agent" ? "bg-plum-soft text-plum" : "bg-page text-muted");

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-extrabold tracking-tight">Audit log</h1>
      <p className="mt-1 text-sm text-muted">Who changed a price, status, payment, quote or role, and when. It records itself and can&apos;t be edited. Changes from before today aren&apos;t included.</p>
      <div className="mt-5">
        <label htmlFor="audit-search" className="sr-only">Search the log</label>
        <input id="audit-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search, e.g. an order number or “price”" className="field" />
      </div>
      {error && <div className="mt-5"><Alert>{error}</Alert></div>}
      <div className="mt-5">
        {!current && !error ? <SkeletonRows rows={5} height="h-14" /> : current && current.items.length === 0 ? (
          <EmptyState title="Nothing recorded yet"><p>Changes will appear here as your team works.</p></EmptyState>
        ) : current && (
          <>
            <ul className="card divide-y divide-line overflow-hidden">
              {current.items.map((e) => (
                <li key={e.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{e.order_id ? <Link href={`/admin/orders/${e.order_id}`} className="hover:text-plum hover:underline">{e.summary}</Link> : e.summary}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className={`rounded-full px-2 py-0.5 font-semibold ${tone(e.actor_kind)}`}>{e.actor_kind}</span>
                      <span className="font-semibold text-ink/80">{e.actor_name}</span>
                    </p>
                  </div>
                  <p className="shrink-0 text-xs text-muted">{dateTimeLabel(e.at)}</p>
                </li>
              ))}
            </ul>
            {current.more && <button type="button" onClick={more} disabled={loadingMore} className="btn-secondary mt-4 w-full">{loadingMore ? "Loading…" : "Show older"}</button>}
          </>
        )}
      </div>
    </div>
  );
}

export default function AuditPage() {
  return (
    <RequireAuth allow="super_admin" loginPath="/admin/login" fallback={<SkeletonRows rows={3} />}>
      <AuditView />
    </RequireAuth>
  );
}
