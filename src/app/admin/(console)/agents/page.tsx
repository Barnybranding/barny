"use client";
import { useCallback, useEffect, useState } from "react";
import { inviteAgent, listStaff, manageAgent, setStaffDisplayName } from "@/lib/portal/api";
import { validEmail } from "@/lib/portal/auth";
import { dateLabel } from "@/lib/portal/format";
import type { StaffMember } from "@/lib/portal/types";
import { RequireAuth, useAuth } from "@/components/portal/auth-provider";
import { Alert, SkeletonRows } from "@/components/portal/ui";

function StaffManager() {
  const { userId } = useAuth();
  const [staff, setStaff] = useState<StaffMember[] | null>(null);
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<StaffMember | null>(null);
  const [handTo, setHandTo] = useState("");

  const load = useCallback(() => { listStaff().then(setStaff).catch((e) => setNotice({ tone: "error", text: e.message })); }, []);
  useEffect(load, [load]);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setNotice({ tone: "error", text: "Enter the agent's name." });
    if (!validEmail(email.trim())) return setNotice({ tone: "error", text: "Enter a valid email address." });
    setBusy("invite");
    setNotice(null);
    try {
      await inviteAgent(email.trim(), name.trim());
      setNotice({ tone: "success", text: `Invitation sent to ${email.trim()}. They'll set their own password from the email.` });
      setName("");
      setEmail("");
      load();
    } catch (err) {
      setNotice({ tone: "error", text: (err as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function act(action: "promote" | "demote" | "reactivate" | "reset_mfa", member: StaffMember, confirmText: string) {
    if (!confirm(confirmText)) return;
    setBusy(member.user_id);
    setNotice(null);
    try {
      await manageAgent(action, member.user_id);
      setNotice({ tone: "success", text: action === "promote" ? "Promoted to super admin." : action === "demote" ? "Changed to agent." : action === "reset_mfa" ? "Two-step verification reset. They will set it up again at their next sign-in." : "Account reactivated. They can sign in again." });
      load();
    } catch (err) {
      setNotice({ tone: "error", text: (err as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function deactivate() {
    if (!leaving) return;
    setBusy(leaving.user_id);
    setNotice(null);
    try {
      const res = await manageAgent("deactivate", leaving.user_id, handTo || undefined);
      const n = res.orders_moved ?? 0;
      setNotice({
        tone: "success",
        text: `${leaving.display_name || leaving.email} was deactivated.${n > 0 ? (handTo ? ` ${n} open order${n === 1 ? "" : "s"} handed over, and the customer${n === 1 ? " was" : "s were"} told in the chat.` : ` ${n} open order${n === 1 ? " is" : "s are"} back on the waiting list, and the customer${n === 1 ? " was" : "s were"} told in the chat.`) : ""}`,
      });
      setLeaving(null);
      setHandTo("");
      load();
    } catch (err) {
      setNotice({ tone: "error", text: (err as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function rename(member: StaffMember) {
    const next = prompt(`Name shown to customers and colleagues for ${member.email}`, member.display_name ?? "");
    if (next == null || next.trim() === (member.display_name ?? "")) return;
    setBusy(member.user_id);
    setNotice(null);
    try {
      await setStaffDisplayName(member.user_id, next);
      setNotice({ tone: "success", text: "Name updated." });
      load();
    } catch (err) {
      setNotice({ tone: "error", text: (err as Error).message });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-extrabold tracking-tight">Staff</h1>
      <p className="mt-1 text-sm text-muted">Invite agents and control who can manage the business.</p>

      {notice && <div className="mt-5"><Alert tone={notice.tone}>{notice.text}</Alert></div>}

      <form onSubmit={invite} className="card mt-6 grid gap-4 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-6" noValidate>
        <div>
          <label htmlFor="agent-name" className="label">Full name</label>
          <input id="agent-name" value={name} onChange={(e) => setName(e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="agent-email" className="label">Email address</label>
          <input id="agent-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
        </div>
        <button type="submit" disabled={busy === "invite"} className="btn-primary">{busy === "invite" ? "Sending…" : "Send invite"}</button>
      </form>

      <div className="mt-8">
        {staff === null ? (
          <SkeletonRows rows={3} height="h-16" />
        ) : (
          <ul className="space-y-3">
            {staff.map((m) => {
              const me = m.user_id === userId;
              const colleagues = (staff ?? []).filter((x) => x.active && x.user_id !== m.user_id);
              return (
                <li key={m.user_id} className={`card flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5 ${m.active ? "" : "bg-page"}`}>
                  <div>
                    <p className="font-semibold">{m.display_name || "No name set"} <span className="font-normal text-muted">· {m.email}</span> {me && <span className="text-sm font-normal text-muted">(you)</span>} {!m.active && <span className="ml-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-danger ring-1 ring-inset ring-red-200">Deactivated</span>}</p>
                    <p className="text-sm text-muted">{m.role === "super_admin" ? "Super admin" : "Agent"} · joined {dateLabel(m.created_at)}{m.active ? ` · ${m.open_orders} open order${m.open_orders === 1 ? "" : "s"}` : ""}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={busy === m.user_id} onClick={() => void rename(m)} className="btn-secondary px-4 py-2">Rename</button>
                    {!m.active && <button type="button" disabled={busy === m.user_id} onClick={() => act("reactivate", m, `Reactivate ${m.display_name || m.email}? They will be able to sign in and work again.`)} className="btn-primary px-4 py-2">Reactivate</button>}
                  </div>
                  {!me && m.active && (
                    <div className="flex flex-wrap gap-2">
                      {m.role === "agent" ? (
                        <button type="button" disabled={busy === m.user_id} onClick={() => act("promote", m, `Make ${m.email} a super admin? They will be able to manage staff and the catalogue.`)} className="btn-secondary px-4 py-2">Make super admin</button>
                      ) : (
                        <button type="button" disabled={busy === m.user_id} onClick={() => act("demote", m, `Change ${m.email} back to an agent?`)} className="btn-secondary px-4 py-2">Make agent</button>
                      )}
                      <button type="button" disabled={busy === m.user_id} onClick={() => act("reset_mfa", m, `Reset two-step verification for ${m.email}? Use this if they lost their phone. They will set it up again when they next sign in.`)} className="btn-secondary px-4 py-2">Reset 2-step</button>
                      <button type="button" disabled={busy === m.user_id} onClick={() => { setLeaving(m); setHandTo(""); }} className="btn-secondary px-4 py-2 text-danger">Deactivate</button>
                    </div>
                  )}
                  {leaving?.user_id === m.user_id && (
                    <div className="basis-full rounded-xl border border-red-200 bg-red-50 p-4 text-sm">
                      <p className="font-semibold">Deactivate {m.display_name || m.email}?</p>
                      <p className="mt-1 text-ink/80">They lose access straight away and can&apos;t sign in. Their name and history stay, and you can reactivate them any time.</p>
                      {m.open_orders > 0 ? (
                        <div className="mt-3">
                          <label htmlFor="hand-to" className="label">They have {m.open_orders} open order{m.open_orders === 1 ? "" : "s"}. What should happen to {m.open_orders === 1 ? "it" : "them"}?</label>
                          <select id="hand-to" value={handTo} onChange={(e) => setHandTo(e.target.value)} className="field bg-surface">
                            <option value="">Put {m.open_orders === 1 ? "it" : "them"} back on the waiting list</option>
                            {colleagues.map((c) => <option key={c.user_id} value={c.user_id}>Hand over to {c.display_name || c.email}</option>)}
                          </select>
                          <p className="mt-1 text-xs text-muted">Each customer is told in their order chat.</p>
                        </div>
                      ) : <p className="mt-2 text-muted">They have no open orders.</p>}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button type="button" disabled={busy === m.user_id} onClick={() => void deactivate()} className="btn-primary bg-danger px-4 py-2">{busy === m.user_id ? "Deactivating…" : "Deactivate"}</button>
                        <button type="button" onClick={() => setLeaving(null)} className="btn-secondary px-4 py-2">Cancel</button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function StaffPage() {
  return (
    <RequireAuth allow="super_admin" loginPath="/admin/login" fallback={<SkeletonRows rows={3} />}>
      <StaffManager />
    </RequireAuth>
  );
}
