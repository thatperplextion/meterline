import { NextResponse } from "next/server";
import { optimiseWorkload } from "@/lib/engine";
import { getClientIp, getReportLimiter, tooManyRequests } from "@/lib/ratelimit";
import { getStore } from "@/lib/store";
import { validateWorkloadLines } from "@/lib/workload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limit = getReportLimiter().check(getClientIp(request.headers));
  if (!limit.allowed) return tooManyRequests(limit);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, code: "bad_request", message: "Body must be JSON." }, { status: 400 });
  }

  const checked = validateWorkloadLines(body);
  if (!checked.ok) {
    return NextResponse.json({ ok: false, code: "invalid_workload", errors: checked.errors }, { status: 422 });
  }

  try {
    const result = optimiseWorkload(checked.lines);
    const stored = await getStore().saveReport({ workload: { lines: checked.lines }, result });
    return NextResponse.json({ ok: true, id: stored.id, url: `/r/${stored.id}` });
  } catch (err) {
    console.error("Failed to build report", err);
    return NextResponse.json(
      { ok: false, code: "report_failed", message: "Could not save the report. Try again." },
      { status: 500 },
    );
  }
}
