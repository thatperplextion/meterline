import { describe, expect, it } from "vitest";
import { evaluateModel, optimiseLine, optimiseWorkload } from "./engine";
import { getModel, ROUTING_RULES } from "./catalog";
import { newLine, type WorkloadLine } from "./workload";

function line(partial: Partial<WorkloadLine>): WorkloadLine {
  return newLine({
    id: "l1",
    name: "Test line",
    providerId: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 100_000,
    avgInputTokens: 4000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    cachePrefixShare: 0,
    batchShare: 0,
    ...partial,
  });
}

describe("cost engine: current cost", () => {
  it("computes current monthly cost from published list prices", () => {
    // 1,000 requests x (2,000 in x $8 + 500 out x $40) / 1M = $36
    const l = line({
      modelId: "gpt-6.3-astra",
      qualityRequirement: "frontier",
      requestsPerMonth: 1000,
      avgInputTokens: 2000,
      avgOutputTokens: 500,
    });
    const res = optimiseLine(l);
    expect(res.current.monthlyCost).toBeCloseTo(36, 9);
    // Cheapest frontier model for this mix is Gemini 4 Neon ($3 / $15):
    // 1,000 x (2,000 x $3 + 500 x $15) / 1M = $13.50
    expect(res.recommended.modelId).toBe("gemini-4-neon");
    expect(res.recommended.monthlyCost).toBeCloseTo(13.5, 9);
    expect(res.savings.downgrade).toBeCloseTo(22.5, 9);
    expect(res.savings.total).toBeCloseTo(22.5, 9);
  });

  it("applies long-context prices when the average prompt exceeds the threshold", () => {
    const haiku = getModel("claude-haiku-5.5")!;
    const short = evaluateModel(haiku, line({ modelId: "claude-haiku-5.5", requestsPerMonth: 100, avgInputTokens: 50_000, avgOutputTokens: 1000 }));
    const long = evaluateModel(haiku, line({ modelId: "claude-haiku-5.5", requestsPerMonth: 100, avgInputTokens: 150_000, avgOutputTokens: 1000 }));
    // <=100K: $0.10 in / $0.50 out -> 100 x (50,000 x 0.10 + 1,000 x 0.50) / 1M = $0.55
    expect(short.stdMonthly).toBeCloseTo(0.55, 9);
    expect(short.longContextApplied).toBe(false);
    // >100K: $0.50 in / $2.50 out -> 100 x (150,000 x 0.50 + 1,000 x 2.50) / 1M = $7.75
    expect(long.stdMonthly).toBeCloseTo(7.75, 9);
    expect(long.longContextApplied).toBe(true);
  });
});

describe("cost engine: levers are not double-counted", () => {
  it("batch applies only to the batch share of the post-cache cost", () => {
    // Current model is kept (frontier bar), caching on 60% prefix, half the requests can wait.
    const l = line({
      modelId: "gpt-6.2-sol",
      qualityRequirement: "frontier",
      cachePrefixShare: 0.6,
      batchShare: 0.5,
    });
    const res = optimiseLine(l);
    expect(res.downgraded).toBe(false);
    expect(res.recommended.modelId).toBe("gpt-6.2-sol");

    // Standard: 100k x (4,000 x $2 + 500 x $10) / 1M = $1,300
    expect(res.current.monthlyCost).toBeCloseTo(1300, 9);
    // Cache: 2,400 cached tokens per request at 10% write ($2.50) + 90% read ($0.10)
    // = (1,600 x 2 + 2,400 x 0.34 + 500 x 10) / 1M = $0.009016 per request -> $901.60
    expect(res.savings.caching).toBeCloseTo(398.4, 9);
    // Batch: 50% of requests at 50% of the POST-CACHE cost -> $901.60 - $676.20 = $225.40
    // If batch were wrongly applied to pre-cache cost it would be 0.5 x 0.5 x $1,300 = $325.
    expect(res.savings.batch).toBeCloseTo(225.4, 9);
    expect(res.savings.batch).not.toBeCloseTo(325, 2);
    // Combined savings equal current minus optimised, so nothing is counted twice.
    expect(res.savings.caching + res.savings.batch).toBeCloseTo(1300 - 676.2, 9);
    expect(res.recommended.monthlyCost).toBeCloseTo(676.2, 9);
  });

  it("lever savings always sum exactly to current minus optimised for every requirement", () => {
    for (const qualityRequirement of ["frontier", "good_enough", "cheapest"] as const) {
      for (const batchShare of [0, 0.25, 0.5, 1]) {
        const l = line({ qualityRequirement, cachePrefixShare: 0.6, batchShare });
        const res = optimiseLine(l);
        const sum = res.savings.downgrade + res.savings.caching + res.savings.batch + res.savings.routing;
        expect(sum).toBeCloseTo(res.current.monthlyCost - res.recommended.monthlyCost, 8);
        expect(res.savings.total).toBeCloseTo(sum, 10);
        expect(res.recommended.monthlyCost).toBeGreaterThan(0);
        expect(res.recommended.monthlyCost).toBeLessThanOrEqual(res.current.monthlyCost + 1e-9);
        // No single lever can take more than what was left before it.
        expect(res.savings.downgrade).toBeLessThanOrEqual(res.current.monthlyCost + 1e-9);
        expect(res.savings.caching).toBeLessThanOrEqual(res.current.monthlyCost - res.savings.downgrade + 1e-9);
        expect(res.savings.batch).toBeLessThanOrEqual(res.current.monthlyCost - res.savings.downgrade - res.savings.caching + 1e-9);
        expect(res.savings.routing).toBeLessThanOrEqual(
          res.current.monthlyCost - res.savings.downgrade - res.savings.caching - res.savings.batch + 1e-9,
        );
      }
    }
  });

  it("committed capacity is 20% of optimised spend, applied last", () => {
    const l = line({
      modelId: "gpt-6.3-astra",
      qualityRequirement: "frontier",
      requestsPerMonth: 1000,
      avgInputTokens: 2000,
      avgOutputTokens: 500,
    });
    const report = optimiseWorkload([l], new Date("2026-12-21T00:00:00Z"));
    const { totals } = report;
    expect(totals.currentMonthly).toBeCloseTo(36, 9);
    expect(totals.optimisedMonthly).toBeCloseTo(13.5, 9);
    expect(totals.committedDiscount).toBeCloseTo(2.7, 9); // 20% of 13.50, not of 36
    expect(totals.meterlineMonthly).toBeCloseTo(10.8, 9);
    expect(totals.annualSavings).toBeCloseTo(22.5 * 12, 9);
    expect(totals.annualSavingsWithMeterline).toBeCloseTo((36 - 10.8) * 12, 9);
    expect(totals.selfServeMonthlySavings).toBeCloseTo(
      totals.levers.downgrade + totals.levers.caching + totals.levers.batch + totals.levers.routing,
      8,
    );
    expect(totals.optimisedMonthly - totals.committedDiscount).toBeCloseTo(totals.meterlineMonthly, 9);
  });
});

describe("cost engine: caching", () => {
  it("prices caching on the replacement model, not on the model being replaced", () => {
    // Current Sonnet 5.5, "good enough" -> cheapest mid model is DeepSeek V4.1 Flash.
    const l = line({
      modelId: "claude-sonnet-5.5",
      providerId: "anthropic",
      qualityRequirement: "good_enough",
      cachePrefixShare: 0.5,
      batchShare: 0,
    });
    const res = optimiseLine(l);
    expect(res.recommended.modelId).toBe("deepseek-flash");
    expect(res.downgraded).toBe(true);
    // DeepSeek Flash: 2,000 cached tokens x 90% read at $0.006 (no write fee)
    // = (2,000 x 0.30 + 2,000 x 0.9 x 0.006 + 500 x 1.20) / 1M = $0.0012108 per request
    // Caching saving = (0.0018 - 0.0012108) x 100k = $58.92
    expect(res.savings.caching).toBeCloseTo(58.92, 6);
    // Caching at the old model's prices would have been $332 (1,300 -> 968). Not used.
    expect(res.savings.caching).not.toBeCloseTo(332, 0);
    // Downgrade saving is measured at list prices before caching: 1,300 - 180 = 1,120
    expect(res.savings.downgrade).toBeCloseTo(1120, 9);
  });

  it("does not count caching when the model has no published cache price", () => {
    const small = getModel("mistral-small-4")!;
    const ev = evaluateModel(small, line({ modelId: "mistral-small-4", cachePrefixShare: 0.8, batchShare: 0 }));
    expect(ev.cacheApplied).toBe(false);
    expect(ev.cacheSaving).toBe(0);
    expect(ev.finalMonthly).toBeCloseTo(ev.stdMonthly, 9);
  });

  it("ignores cached prefixes shorter than the model's minimum cacheable length", () => {
    // 1,000 input tokens x 50% prefix = 500 cached tokens, below the 1,024 minimum.
    const haiku = getModel("claude-haiku-5.5")!;
    const ev = evaluateModel(haiku, line({ modelId: "claude-haiku-5.5", avgInputTokens: 1000, cachePrefixShare: 0.5, batchShare: 0 }));
    expect(ev.cacheApplied).toBe(false);
    expect(ev.cacheSaving).toBe(0);
  });

  it("honours Groq's rule that batch does not stack with caching", () => {
    // gpt-oss-120b: $0.33 in, $0.71 out, cached input 50% off, batch 50% off, no stacking.
    const groq = getModel("gpt-oss-120b")!;
    const ev = evaluateModel(groq, line({ modelId: "gpt-6.3-astra", avgInputTokens: 4000, avgOutputTokens: 500, cachePrefixShare: 0.6, batchShare: 0.5 }));
    const std = (4000 * 0.33 + 500 * 0.71) / 1e6; // 0.001675
    const cached = (1600 * 0.33 + 2400 * 0.9 * 0.165 + 500 * 0.71) / 1e6; // 0.0012394
    const finalPerReq = 0.5 * cached + 0.5 * std * 0.5;
    expect(ev.finalMonthly).toBeCloseTo(finalPerReq * 100_000, 9);
    expect(ev.cacheSaving).toBeCloseTo((std - (0.5 * cached + 0.5 * std)) * 100_000, 9);
    expect(ev.batchSaving).toBeCloseTo((0.5 * cached + 0.5 * std - finalPerReq) * 100_000, 9);
  });
});

describe("cost engine: batch", () => {
  it("counts batch savings only on the share that can wait", () => {
    const sol = getModel("gpt-6.2-sol")!;
    const none = evaluateModel(sol, line({ batchShare: 0 }));
    const quarter = evaluateModel(sol, line({ batchShare: 0.25 }));
    const half = evaluateModel(sol, line({ batchShare: 0.5 }));
    expect(none.batchSaving).toBe(0);
    expect(quarter.batchApplied).toBe(true);
    // 25% of $1,300 at 50% off = $162.50; 50% = $325
    expect(quarter.batchSaving).toBeCloseTo(162.5, 9);
    expect(half.batchSaving).toBeCloseTo(325, 9);
    expect(half.batchSaving).toBeCloseTo(2 * quarter.batchSaving, 9);
  });

  it("does not count batch savings for DeepSeek, which has no batch discount", () => {
    const l = line({
      modelId: "deepseek-v4-pro",
      providerId: "deepseek",
      qualityRequirement: "frontier",
      batchShare: 1,
    });
    const res = optimiseLine(l);
    expect(res.savings.batch).toBe(0);
    expect(res.notes.some((n) => n.includes("no batch discount"))).toBe(true);
  });
});

describe("cost engine: downgrade, routing and quality tiers", () => {
  it("picks a model that meets the quality requirement for the task type", () => {
    const base = { modelId: "gpt-6.3-astra", taskType: "chat" as const };

    const frontier = optimiseLine(line({ ...base, qualityRequirement: "frontier" }));
    expect(frontier.recommended.modelId).toBe("gemini-4-neon");
    expect(frontier.recommended.tier).toBe("frontier");
    expect(frontier.routing).toBeNull();

    const good = optimiseLine(line({ ...base, qualityRequirement: "good_enough" }));
    expect(good.recommended.modelId).toBe("deepseek-flash");
    expect(good.recommended.tier).toBe("mid");

    const cheapest = optimiseLine(line({ ...base, qualityRequirement: "cheapest" }));
    expect(cheapest.recommended.modelId).toBe("gpt-6-luna");
    expect(cheapest.recommended.tier).toBe("budget");
    expect(cheapest.routing).toBeNull();
  });

  it("routes only the easy share to a small model and keeps the rest on the recommended model", () => {
    const l = line({ modelId: "gpt-6.3-astra", taskType: "chat", qualityRequirement: "good_enough" });
    const res = optimiseLine(l);
    expect(res.recommended.modelId).toBe("deepseek-flash");
    expect(res.routing).not.toBeNull();
    expect(res.routing!.targetModelId).toBe("gpt-6-luna");
    expect(res.routing!.share).toBe(ROUTING_RULES.chat.share);

    const midEval = evaluateModel(getModel("deepseek-flash")!, l).finalMonthly; // 109.296
    const smallEval = evaluateModel(getModel("gpt-6-luna")!, l).finalMonthly; // 40.39
    const expectedRouting = 0.35 * (midEval - smallEval);
    expect(res.savings.routing).toBeCloseTo(expectedRouting, 9);
    // Rest of the traffic (65%) stays on DeepSeek Flash; optimised = mid - routing saving.
    expect(res.recommended.monthlyCost).toBeCloseTo(midEval - expectedRouting, 9);
    expect(res.recommended.monthlyCost).toBeGreaterThan(0.65 * smallEval);
    expect(res.changeDescription).toContain("35%");
    expect(res.reason).toContain("GPT-6 Luna");
  });

  it("keeps the current model when it is already the cheapest that meets the bar, and invents no savings", () => {
    // Ministral 3 8B is the cheapest chat model on this input/output mix.
    const l = line({
      modelId: "ministral-3-8b",
      providerId: "mistral",
      qualityRequirement: "cheapest",
      requestsPerMonth: 100_000,
      avgInputTokens: 1000,
      avgOutputTokens: 500,
      cachePrefixShare: 0,
      batchShare: 0,
    });
    const report = optimiseWorkload([l]);
    const res = report.lines[0];
    expect(res.downgraded).toBe(false);
    expect(res.recommended.modelId).toBe("ministral-3-8b");
    expect(res.savings.downgrade).toBe(0);
    expect(res.savings.caching).toBe(0);
    expect(res.savings.batch).toBe(0);
    expect(res.savings.routing).toBe(0);
    expect(res.savings.total).toBeLessThan(1e-9);
    expect(report.totals.optimisedMonthly).toBeCloseTo(report.totals.currentMonthly, 9);
    expect(report.efficient).toBe(true);
    expect(report.tier).toBe("low");
    expect(report.message).toContain("did not invent");
    expect(report.headline.length).toBeGreaterThan(10);
  });

  it("marks small savings as low tier and large savings as high tier", () => {
    // Small: 200 requests on Astra -> saving is a few dollars.
    const small = optimiseWorkload([
      line({ modelId: "gpt-6.3-astra", qualityRequirement: "frontier", requestsPerMonth: 200, avgInputTokens: 2000, avgOutputTokens: 500 }),
    ]);
    expect(small.tier).toBe("low");
    expect(small.efficient).toBe(false);

    // Large: the full scenario saves over $1,000 a month even before committed capacity.
    const large = optimiseWorkload([line({ modelId: "gpt-6.3-astra", cachePrefixShare: 0.6, batchShare: 0.5 })]);
    expect(large.tier).toBe("high");
    expect(large.totals.monthlySavingsWithMeterline).toBeGreaterThan(1000);
    // 5,200 current -> DeepSeek Flash $180, cache $70.704, no batch, routing $26.1366
    expect(large.totals.levers.downgrade).toBeCloseTo(5020, 9);
    expect(large.totals.levers.caching).toBeCloseTo(70.704, 9);
    expect(large.totals.levers.batch).toBeCloseTo(0, 9);
    // Small model GPT-6 Luna after cache + 50% batch: $34.62/month. Routing = 35% of the gap.
    expect(large.totals.levers.routing).toBeCloseTo(0.35 * (109.296 - 34.62), 6);
    expect(large.totals.optimisedMonthly).toBeCloseTo(109.296 - 0.35 * (109.296 - 34.62), 6);
    expect(large.totals.annualSavings).toBeCloseTo(large.totals.selfServeMonthlySavings * 12, 9);
    expect(large.totals.annualSavingsWithMeterline).toBeCloseTo(large.totals.monthlySavingsWithMeterline * 12, 9);
    expect(large.headline).toContain("$");
  });

  it("returns three ranked model options per line with tier, cost and trade-off", () => {
    const res = optimiseLine(line({ modelId: "gpt-6.3-astra", taskType: "code", qualityRequirement: "good_enough", cachePrefixShare: 0.3, batchShare: 0.5 }));
    expect(res.topOptions).toHaveLength(3);
    const costs = res.topOptions.map((o) => o.monthlyCost);
    expect(costs).toEqual([...costs].sort((a, b) => a - b));
    for (const opt of res.topOptions) {
      expect(["frontier", "mid", "budget"]).toContain(opt.tier);
      expect(opt.tradeoff.length).toBeGreaterThan(10);
      expect(opt.sourceUrl).toMatch(/^https:\/\//);
      expect(opt.evidence.length).toBeGreaterThan(10);
    }
    // "Good enough" options never include budget-tier models.
    expect(res.topOptions.every((o) => o.tier !== "budget")).toBe(true);
  });
});
