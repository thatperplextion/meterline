import { NextResponse } from "next/server";
import { SPEND_BANDS } from "@/lib/format";
import { alertEmail, reportEmail, sendEmail } from "@/lib/email";
import { formatUsd } from "@/lib/format";
import { getClientIp, getLeadLimiter, tooManyRequests } from "@/lib/ratelimit";
import { getStore, isValidReportId } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function clean(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const v = value.trim().slice(0, max);
  return v ? v : undefined;
}

function appUrl(request: Request): string {
  const configured = (process.env.NEXT_PUBLIC_APP_URL ?? "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  try {
    return new URL(request.url).origin;
  } catch {
    return "";
  }
}

export async function POST(request: Request) {
  const limit = getLeadLimiter().check(getClientIp(request.headers));
  if (!limit.allowed) return tooManyRequests(limit);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, code: "bad_request", message: "Body must be JSON." }, { status: 400 });
  }
  const o = (body ?? {}) as Record<string, unknown>;

  const kind = o.kind === "alerts" ? "alerts" : "report";
  const email = clean(o.email, 254)?.toLowerCase();
  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ ok: false, code: "invalid_email", message: "Enter a valid email address." }, { status: 422 });
  }
  const company = clean(o.company, 120);
  const role = clean(o.role, 80);
  const spendBandRaw = clean(o.spendBand, 60);
  const spendBand = spendBandRaw && (SPEND_BANDS as readonly string[]).includes(spendBandRaw) ? spendBandRaw : undefined;
  const stack = clean(o.stack, 400);

  const store = getStore();
  const baseUrl = appUrl(request);
  const now = new Date().toISOString();

  if (kind === "alerts") {
    await store.saveLead({ reportId: null, kind, email, company, role, spendBand, stack, createdAt: now });
    const mail = { ...alertEmail(baseUrl && o.reportId ? `${baseUrl}/r/${String(o.reportId)}` : undefined), to: email };
    const emailResult = await sendEmail(mail);
    return NextResponse.json({ ok: true, emailed: emailResult.delivered, emailMode: emailResult.mode });
  }

  const reportId = typeof o.reportId === "string" ? o.reportId : "";
  if (!isValidReportId(reportId)) {
    return NextResponse.json({ ok: false, code: "invalid_report", message: "Report not found." }, { status: 404 });
  }
  const report = await store.getReport(reportId);
  if (!report) {
    return NextResponse.json({ ok: false, code: "invalid_report", message: "Report not found." }, { status: 404 });
  }

  await store.saveLead({ reportId, kind, email, company, role, spendBand, createdAt: now });

  const reportUrl = `${baseUrl}/r/${reportId}`;
  const { totals, headline } = report.payload.result;
  const annual = formatUsd(totals.annualSavingsWithMeterline, { compact: true });
  const emailResult = await sendEmail({ ...reportEmail(reportUrl, headline, annual), to: email });

  return NextResponse.json({
    ok: true,
    emailed: emailResult.delivered,
    emailMode: emailResult.mode,
    reportUrl: `/r/${reportId}`,
  });
}
