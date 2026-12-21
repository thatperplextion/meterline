"use client";

import { useState } from "react";
import { SPEND_BANDS } from "@/lib/format";

interface Props {
  reportId: string;
  mode: "report" | "alerts";
  stack?: string;
}

interface Result {
  ok: true;
  emailed: boolean;
  emailMode: string;
}

export default function LeadForm({ reportId, mode, stack }: Props) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Result | null>(null);

  const isAlerts = mode === "alerts";
  const fieldId = isAlerts ? "alerts" : "report";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      setError("Enter a valid email address, like you@company.com.");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: mode,
          reportId,
          email: trimmed,
          company: company.trim() || undefined,
          role: role.trim() || undefined,
          spendBand: spendBand || undefined,
          stack: isAlerts ? stack : undefined,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok: true; emailed: boolean; emailMode: string }
        | { ok: false; message?: string }
        | null;
      if (!res.ok || !data || !data.ok) {
        setError((data && !data.ok && data.message) || "Could not save your details. Try again in a moment.");
        return;
      }
      setDone({ ok: true, emailed: data.emailed, emailMode: data.emailMode });
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-[2px] border border-forest/40 bg-forest/[0.06] p-5" role="status">
        <p className="font-serif text-xl font-semibold text-ink">
          {isAlerts ? "You are on the price-drop list." : "Saved. Your report link is ready."}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-quiet">
          {isAlerts
            ? "We will email you when a model in your stack changes price or a cheaper option appears that fits your workload."
            : done.emailed
              ? "We sent an email with a link to this report. Check your inbox (and spam folder)."
              : "Email sending is not configured on this server, so the message was written to the local outbox (.data/outbox.log). Your report link is in the address bar and below."}
        </p>
        {!isAlerts ? (
          <p className="mt-3 font-mono text-xs break-all text-forest">{typeof window !== "undefined" ? window.location.href : ""}</p>
        ) : null}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`${fieldId}-email`}>
            Work email *
          </label>
          <input
            id={`${fieldId}-email`}
            type="email"
            className="field"
            autoComplete="email"
            required
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor={`${fieldId}-company`}>
            Company <span className="normal-case opacity-60">(optional)</span>
          </label>
          <input
            id={`${fieldId}-company`}
            type="text"
            className="field"
            autoComplete="organization"
            maxLength={120}
            placeholder="Acme Support Co"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </div>
        {!isAlerts ? (
          <>
            <div>
              <label className="label" htmlFor={`${fieldId}-role`}>
                Role <span className="normal-case opacity-60">(optional)</span>
              </label>
              <input
                id={`${fieldId}-role`}
                type="text"
                className="field"
                autoComplete="organization-title"
                maxLength={80}
                placeholder="Engineering lead"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor={`${fieldId}-spend`}>
                Monthly LLM spend <span className="normal-case opacity-60">(optional)</span>
              </label>
              <select
                id={`${fieldId}-spend`}
                className="field"
                value={spendBand}
                onChange={(e) => setSpendBand(e.target.value)}
              >
                <option value="">Prefer not to say</option>
                {SPEND_BANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-signal-deep">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary" disabled={sending}>
          {sending ? "Sending…" : isAlerts ? "Notify me when prices drop" : "Email me this report"}
        </button>
        <p className="max-w-xs text-xs leading-relaxed text-quiet">
          {isAlerts
            ? "One email when prices change for your stack. No newsletter."
            : "We send a link to this report. Your email is never shown on the public page."}
        </p>
      </div>
    </form>
  );
}
