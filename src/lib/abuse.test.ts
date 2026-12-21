import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRateLimiter, getClientIp } from "./ratelimit";
import { createLocalStore, isValidReportId } from "./store";
import { optimiseWorkload } from "./engine";
import { newLine } from "./workload";

describe("rate limiting", () => {
  it("allows requests up to the limit per key and blocks until the window resets", () => {
    const limiter = createRateLimiter({ limit: 3, windowMs: 60_000 });
    const t0 = 1_000_000;
    expect(limiter.check("1.2.3.4", t0).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", t0 + 1).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", t0 + 2).allowed).toBe(true);
    const blocked = limiter.check("1.2.3.4", t0 + 3);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBe(60);
    // Other IPs are unaffected.
    expect(limiter.check("5.6.7.8", t0 + 3).allowed).toBe(true);
    // Window reset lets the first IP through again.
    expect(limiter.check("1.2.3.4", t0 + 60_001).allowed).toBe(true);
  });

  it("reads the client IP from proxy headers", () => {
    expect(getClientIp(new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }))).toBe("203.0.113.9");
    expect(getClientIp(new Headers({ "x-real-ip": "198.51.100.4" }))).toBe("198.51.100.4");
    expect(getClientIp(new Headers())).toBe("unknown");
  });
});

describe("local store fallback, daily LLM cap and public reports", () => {
  let dir = "";
  const prevDataDir = process.env.DATA_DIR;

  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "meterline-test-"));
    process.env.DATA_DIR = dir;
  });

  afterAll(async () => {
    if (prevDataDir === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = prevDataDir;
    await rm(dir, { recursive: true, force: true });
  });

  it("reserves LLM spend up to the daily cap and refuses the call that would pass it", async () => {
    const store = createLocalStore();
    const day = "2026-12-21";
    const cap = 5;
    // 22 calls of $0.23 use $5.06 -> the 22nd must be refused.
    let allowedCount = 0;
    for (let i = 0; i < 25; i++) {
      if (await store.reserveLlmSpend(day, 0.23, cap)) allowedCount++;
    }
    expect(allowedCount).toBe(21); // 21 x 0.23 = 4.83, next would be 5.06
    expect(await store.getLlmSpend(day)).toBeCloseTo(4.83, 8);
    // Settling down frees budget again.
    await store.settleLlmSpend(day, -0.5);
    expect(await store.getLlmSpend(day)).toBeCloseTo(4.33, 8);
    expect(await store.reserveLlmSpend(day, 0.23, cap)).toBe(true);
    // A different day has a fresh budget.
    expect(await store.reserveLlmSpend("2026-12-22", 4.9, cap)).toBe(true);
  });

  it("stores contact leads separately from the public report payload", async () => {
    const store = createLocalStore();
    const lines = [newLine({ id: "l1", modelId: "gpt-6.3-astra" })];
    const result = optimiseWorkload(lines);
    const stored = await store.saveReport({ workload: { lines }, result });
    expect(isValidReportId(stored.id)).toBe(true);

    await store.saveLead({
      reportId: stored.id,
      kind: "report",
      email: "founder@example.com",
      company: "Secret Co",
      role: "CTO",
      spendBand: "$2,000 – $10,000 / month",
      createdAt: new Date().toISOString(),
    });

    const publicReport = await store.getReport(stored.id);
    expect(publicReport).not.toBeNull();
    const publicJson = JSON.stringify(publicReport);
    // Public payload has models, volumes and savings, but no contact details.
    expect(publicJson).toContain("gpt-6.3-astra");
    expect(publicJson).toContain("annualSavings");
    expect(publicJson).not.toContain("founder@example.com");
    expect(publicJson).not.toContain("Secret Co");
    expect(publicJson).not.toContain("CTO");
    // Unknown and malformed ids resolve to nothing.
    expect(await store.getReport("doesnotexist123")).toBeNull();
    expect(await store.getReport("../../etc/passwd")).toBeNull();
  });
});
