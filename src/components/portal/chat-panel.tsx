"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { acceptQuote, getOrderStaffNames, listMessages, listQuotes, sendMessage, subscribeMessages, MAX_UPLOAD_BYTES } from "@/lib/portal/api";
import { dateTimeLabel } from "@/lib/portal/format";
import type { Message, Quote, StaffName } from "@/lib/portal/types";
import { QuoteCard } from "./quote-card";
import { Alert, SkeletonRows } from "./ui";

const IMAGE_RE = /\.(png|jpe?g|gif|webp|avif|heic)(\?.*)?$/i;
const SAFE_URL = /^https:\/\/res\.cloudinary\.com\//;

function Attachment({ message }: { message: Message }) {
  const url = message.attachment_url;
  if (!url || !SAFE_URL.test(url)) return null;
  const name = message.attachment_name || "Attachment";
  if (IMAGE_RE.test(name) || IMAGE_RE.test(url)) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="mt-2 block overflow-hidden rounded-lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url.replace("/upload/", "/upload/w_640,c_limit,q_auto,f_auto/")} alt={name} loading="lazy" className="max-h-72 w-full object-cover" />
      </a>
    );
  }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-2 rounded-lg bg-black/5 px-3 py-2 text-sm font-semibold underline-offset-2 hover:underline">
      <span aria-hidden>📎</span> {name}
    </a>
  );
}

type Props = {
  orderId: string;
  myUserId: string;
  viewer: "customer" | "staff";
  canSend?: boolean;
  disabledReason?: string;
  customerName?: string;
  onOrderChanged?: () => void;
};

export function ChatPanel({ orderId, myUserId, viewer, canSend = true, disabledReason, customerName, onOrderChanged }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [accepting, setAccepting] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [staffNames, setStaffNames] = useState<Record<string, StaffName>>({});
  const bottom = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const add = useCallback((m: Message) => {
    setMessages((current) => (current.some((x) => x.id === m.id) ? current : [...current, m].sort((a, b) => a.created_at.localeCompare(b.created_at))));
  }, []);

  useEffect(() => {
    let active = true;
    listMessages(orderId)
      .then((rows) => { if (active) { setMessages(rows); setError(null); } })
      .catch((e) => { if (active) setError(e.message || "Could not load messages."); })
      .finally(() => { if (active) setLoading(false); });
    const unsubscribe = subscribeMessages(orderId, add);
    return () => { active = false; unsubscribe(); };
  }, [orderId, add]);

  // Quotes shown in the chat: reload when a quote or acceptance message arrives, and every so often so withdrawn or expired states stay current.
  const systemCount = messages.filter((m) => m.kind && m.kind !== "text").length;
  useEffect(() => {
    let active = true;
    const load = () => listQuotes(orderId).then((q) => { if (active) setQuotes(q); }).catch(() => {});
    load();
    const timer = setInterval(load, 20000);
    return () => { active = false; clearInterval(timer); };
  }, [orderId, systemCount]);
  const latestVersion = quotes.reduce((max, q) => Math.max(max, q.version), 0);

  async function accept(q: Quote) {
    setAccepting(true);
    setError(null);
    try {
      await acceptQuote(q.id);
      setQuotes(await listQuotes(orderId));
      onOrderChanged?.();
    } catch (e) {
      setError((e as Error).message || "We couldn't accept that quote. Please try again.");
      listQuotes(orderId).then(setQuotes).catch(() => {});
    } finally {
      setAccepting(false);
    }
  }

  // Look up who each staff message came from (first names only) whenever a
  // sender we have not met yet appears.
  const unknownStaff = [...new Set(messages.filter((m) => m.sender_role !== "customer" && !staffNames[m.sender_id]).map((m) => m.sender_id))].join(",");
  useEffect(() => {
    if (!unknownStaff) return;
    let active = true;
    getOrderStaffNames(orderId).then((rows) => { if (active) setStaffNames(Object.fromEntries(rows.map((r) => [r.user_id, r]))); });
    return () => { active = false; };
  }, [unknownStaff, orderId]);

  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [messages.length]);

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const body = text.trim();
    if ((!body && !file) || sending) return;
    setSending(true);
    setError(null);
    try {
      const sent = await sendMessage(orderId, body, file);
      add(sent);
      setText("");
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
    } catch (err) {
      setError((err as Error).message || "Could not send the message.");
    } finally {
      setSending(false);
    }
  }

  function roleLabel(m: Message) {
    if (m.sender_id === myUserId) return "You";
    if (m.sender_role === "customer") return customerName || "Customer";
    const who = staffNames[m.sender_id];
    // Customers see just the team member's name; staff also see the role.
    if (viewer === "customer") return who?.first_name || "Barny team";
    const title = (who?.role ?? m.sender_role) === "super_admin" ? "Admin" : "Agent";
    return who?.first_name ? `${title} ${who.first_name}` : title;
  }

  return (
    <div className="flex flex-col">
      <div className="h-[26rem] overflow-y-auto rounded-xl border border-line bg-page p-4" role="log" aria-live="polite" aria-label="Order chat">
        {loading ? (
          <SkeletonRows rows={3} height="h-14" />
        ) : messages.length === 0 ? (
          <p className="grid h-full place-items-center text-center text-sm text-muted">
            {viewer === "customer" ? "No messages yet. Say hello — an agent will reply here." : "No messages yet."}
          </p>
        ) : (
          <>
          <ul className="space-y-3">
            {messages.map((m) => {
              if (m.kind === "quote") {
                const q = quotes.find((x) => x.id === m.quote_id);
                return (
                  <li key={m.id} className="flex flex-col items-center gap-1">
                    <p className="text-[11px] font-semibold text-muted">{dateTimeLabel(m.created_at)}</p>
                    {q ? (
                      <QuoteCard quote={q} isLatest={q.version === latestVersion} viewer={viewer} busy={accepting} onAccept={() => void accept(q)} onAskChanges={() => { setText((t) => t || "I'd like to change: "); textarea.current?.focus(); }} />
                    ) : (
                      <p className="rounded-xl bg-surface px-4 py-3 text-sm shadow-sm">{m.body}</p>
                    )}
                  </li>
                );
              }
              if (m.kind === "event") {
                return <li key={m.id} className="text-center text-xs font-semibold text-muted">{m.body} · {dateTimeLabel(m.created_at)}</li>;
              }
              const mine = m.sender_id === myUserId;
              return (
                <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${mine ? "rounded-br-sm bg-plum text-white" : "rounded-bl-sm bg-surface"}`}>
                    <p className={`text-[11px] font-semibold ${mine ? "text-white/70" : "text-muted"}`}>
                      {roleLabel(m)} · {dateTimeLabel(m.created_at)}
                    </p>
                    {m.body && <p className="mt-1 whitespace-pre-wrap break-words">{m.body}</p>}
                    <Attachment message={m} />
                  </div>
                </li>
              );
            })}
          </ul>
          <div ref={bottom} />
          </>
        )}
      </div>

      {error && <div className="mt-3"><Alert>{error}</Alert></div>}

      {canSend ? (
        <form onSubmit={submit} className="mt-3">
          {file && (
            <p className="mb-2 flex items-center gap-2 text-sm text-muted">
              <span aria-hidden>📎</span> {file.name}
              <button type="button" onClick={() => { setFile(null); if (fileInput.current) fileInput.current.value = ""; }} className="font-semibold text-plum hover:underline">Remove</button>
            </p>
          )}
          <div className="flex items-end gap-2">
            <input
              ref={fileInput}
              type="file"
              hidden
              accept="image/*,application/pdf"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                if (f && f.size > MAX_UPLOAD_BYTES) { setError("That file is larger than 10 MB."); e.target.value = ""; return; }
                setFile(f);
              }}
            />
            <button type="button" onClick={() => fileInput.current?.click()} aria-label="Attach a file" className="btn-secondary px-4">📎</button>
            <label htmlFor={`chat-${orderId}`} className="sr-only">Message</label>
            <textarea
              ref={textarea}
              id={`chat-${orderId}`}
              rows={1}
              value={text}
              maxLength={4000}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void submit(); } }}
              placeholder="Type a message…"
              className="field max-h-32 min-h-[46px] flex-1 resize-y py-3"
            />
            <button type="submit" disabled={sending || (!text.trim() && !file)} className="btn-primary px-6">{sending ? "Sending…" : "Send"}</button>
          </div>
        </form>
      ) : (
        <p className="mt-3 rounded-xl bg-page px-4 py-3 text-sm text-muted">{disabledReason}</p>
      )}
    </div>
  );
}
