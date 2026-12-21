import { NextResponse } from "next/server";
import { MAX_INTAKE_CHARS, runIntake } from "@/lib/intake/run";
import { getClientIp, getIntakeLimiter, tooManyRequests } from "@/lib/ratelimit";
import { getLlmConfig } from "@/lib/spend";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUS: Record<string, number> = {
  ai_disabled: 503,
  daily_cap_reached: 429,
  llm_error: 502,
  llm_timeout: 504,
  invalid_output: 422,
};

export async function POST(request: Request) {
  const limit = getIntakeLimiter().check(getClientIp(request.headers));
  if (!limit.allowed) return tooManyRequests(limit);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, code: "bad_request", message: "Body must be JSON." }, { status: 400 });
  }
  const text = typeof (body as { text?: unknown })?.text === "string" ? (body as { text: string }).text.trim() : "";
  if (text.length < 10) {
    return NextResponse.json(
      { ok: false, code: "bad_request", message: "Describe your workload in at least 10 characters." },
      { status: 400 },
    );
  }
  if (text.length > MAX_INTAKE_CHARS) {
    return NextResponse.json(
      { ok: false, code: "too_long", message: `Keep the description under ${MAX_INTAKE_CHARS} characters.` },
      { status: 413 },
    );
  }

  const store = getStore();
  const outcome = await runIntake(text, {
    config: getLlmConfig(),
    ledger: {
      reserve: (day, usd, cap) => store.reserveLlmSpend(day, usd, cap),
      settle: (day, delta) => store.settleLlmSpend(day, delta),
    },
  });

  if (!outcome.ok) {
    return NextResponse.json(
      { ok: false, code: outcome.code, message: outcome.message, errors: outcome.errors },
      { status: STATUS[outcome.code] ?? 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    lines: outcome.lines,
    summary: outcome.summary,
    usage: outcome.usage,
  });
}
