"use client";
import { useState } from "react";

export function AuthCard({ title, intro, children, footer }: { title: string; intro?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="container-page flex min-h-[60vh] items-start justify-center py-10 md:py-16">
      <section className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {intro && <p className="mt-2 text-sm text-muted">{intro}</p>}
        <div className="mt-6">{children}</div>
        {footer && <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-line pt-4 text-sm">{footer}</div>}
      </section>
    </div>
  );
}

export function PasswordInput({ id, value, onChange, autoComplete, label = "Password", hint }: {
  id: string; value: string; onChange: (v: string) => void; autoComplete: string; label?: string; hint?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <input id={id} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required className="field pr-16" />
        <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-plum hover:underline" aria-pressed={show}>
          {show ? "Hide" : "Show"}
        </button>
      </div>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
