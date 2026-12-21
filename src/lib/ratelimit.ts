/**
 * Per-IP fixed-window rate limiter (in-process memory).
 * Good for a single server or one warm serverless instance. At 10,000 reports
 * a day, move the counters to Upstash Redis or Postgres — see ARCHITECTURE.md.
 */

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export interface RateLimiterOptions {
  limit: number;
  windowMs: number;
}

export function createRateLimiter(options: RateLimiterOptions) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  function check(key: string, now = Date.now()): RateLimitResult {
    // Drop expired entries when the map grows large.
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    }
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + options.windowMs });
      return { allowed: true, remaining: options.limit - 1, retryAfterSec: 0 };
    }
    if (entry.count >= options.limit) {
      return { allowed: false, remaining: 0, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
    }
    entry.count += 1;
    return { allowed: true, remaining: options.limit - entry.count, retryAfterSec: 0 };
  }

  function reset(): void {
    hits.clear();
  }

  return { check, reset };
}

type Limiter = ReturnType<typeof createRateLimiter>;

const TEN_MIN = 10 * 60 * 1000;

function envLimit(name: string, fallback: number): number {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : fallback;
}

// Created lazily so env overrides apply at runtime.
let intakeLimiter: Limiter | null = null;
let leadLimiter: Limiter | null = null;
let reportLimiter: Limiter | null = null;

export function getIntakeLimiter(): Limiter {
  intakeLimiter ??= createRateLimiter({ limit: envLimit("INTAKE_RATE_LIMIT_PER_10MIN", 8), windowMs: TEN_MIN });
  return intakeLimiter;
}

export function getLeadLimiter(): Limiter {
  leadLimiter ??= createRateLimiter({ limit: envLimit("LEADS_RATE_LIMIT_PER_10MIN", 10), windowMs: TEN_MIN });
  return leadLimiter;
}

export function getReportLimiter(): Limiter {
  reportLimiter ??= createRateLimiter({ limit: 60, windowMs: TEN_MIN });
  return reportLimiter;
}

/** Best-effort client IP from proxy headers. */
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  return "unknown";
}

export function tooManyRequests(result: RateLimitResult): Response {
  return Response.json(
    {
      ok: false,
      code: "rate_limited",
      message: `Too many requests. Try again in ${result.retryAfterSec} seconds.`,
    },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSec) } },
  );
}
