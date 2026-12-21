/**
 * Transactional email. Resend when RESEND_API_KEY is set, otherwise the email
 * is appended to .data/outbox.log so local runs work with no account.
 */
import { mkdir, appendFile } from "node:fs/promises";
import path from "node:path";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface EmailResult {
  delivered: boolean;
  mode: "resend" | "local-outbox" | "error";
  detail?: string;
}

function outboxPath(): string {
  const dir = process.env.DATA_DIR || path.join(process.cwd(), ".data");
  return path.join(dir, "outbox.log");
}

export async function sendEmail(
  message: EmailMessage,
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<EmailResult> {
  const key = (env.RESEND_API_KEY ?? "").trim();
  if (!key) {
    try {
      await mkdir(path.dirname(outboxPath()), { recursive: true });
      await appendFile(
        outboxPath(),
        `${JSON.stringify({ at: new Date().toISOString(), ...message })}\n`,
        "utf8",
      );
      return { delivered: false, mode: "local-outbox" };
    } catch (err) {
      return { delivered: false, mode: "error", detail: (err as Error).message };
    }
  }

  try {
    const res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        from: env.EMAIL_FROM || "Meterline <onboarding@resend.dev>",
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      return { delivered: false, mode: "error", detail: `Resend HTTP ${res.status}` };
    }
    return { delivered: true, mode: "resend" };
  } catch (err) {
    return { delivered: false, mode: "error", detail: (err as Error).message };
  }
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function reportEmail(reportUrl: string, headline: string, annualSavingsText: string): EmailMessage {
  const safeUrl = escapeHtml(reportUrl);
  const safeHeadline = escapeHtml(headline);
  return {
    to: "",
    subject: `Your Meterline LLM savings report: ${annualSavingsText} a year`,
    text: `${headline}\n\nYour full report is here: ${reportUrl}\n\nThe report shows each workload line, the recommended model change, and how caching, batch pricing and routing add up. Prices are list prices from official provider pages.\n\nMeterline`,
    html: `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;color:#0f172a">
  <p style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#0d9488;font-weight:700">Meterline</p>
  <h1 style="font-size:24px;line-height:1.25;margin:8px 0 16px">${safeHeadline}</h1>
  <p style="font-size:16px;line-height:1.5">Estimated annual savings: <strong>${escapeHtml(annualSavingsText)}</strong></p>
  <p style="margin:24px 0"><a href="${safeUrl}" style="background:#0f172a;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">Open your report</a></p>
  <p style="font-size:14px;line-height:1.5;color:#475569">Or copy this link: <a href="${safeUrl}">${safeUrl}</a></p>
  <p style="font-size:13px;line-height:1.5;color:#64748b">The public report shows models, volumes and savings only. Your email and company stay private.</p>
</div>`,
  };
}

export function alertEmail(reportUrl?: string): EmailMessage {
  return {
    to: "",
    subject: "We will tell you when LLM prices drop for your stack",
    text: `You are on the list. We will email you when a model in your stack changes price or a cheaper option appears that fits your workload.\n\n${reportUrl ? `Your baseline report: ${reportUrl}\n\n` : ""}Meterline`,
    html: `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;color:#0f172a">
  <p style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#0d9488;font-weight:700">Meterline</p>
  <h1 style="font-size:24px;line-height:1.25;margin:8px 0 16px">You are on the price-drop list</h1>
  <p style="font-size:16px;line-height:1.5">We will email you when a model in your stack changes price or a cheaper option appears that fits your workload.</p>
  ${reportUrl ? `<p style="margin:24px 0"><a href="${escapeHtml(reportUrl)}" style="background:#0f172a;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">Open your baseline report</a></p>` : ""}
</div>`,
  };
}
