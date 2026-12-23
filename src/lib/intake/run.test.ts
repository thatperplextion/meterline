import { describe, expect, it, vi } from "vitest";
import { runIntake } from "./run";
import { estimateMaxCallCostUsd, type LlmConfig, type SpendLedger } from "../spend";

const config: LlmConfig = {
  apiKey: "test-key",
  baseUrl: "https://llm.example.test/v1",
  model: "gpt-6-luna",
  inputPricePerM: 0.1,
  outputPricePerM: 0.5,
  dailyCapUsd: 5,
  timeoutMs: 1000,
};

function makeLedger(initialSpent = 0) {
  let spent = initialSpent;
  const calls: { op: string; usd: number }[] = [];
  const ledger: SpendLedger = {
    async reserve(_day, usd, cap) {
      calls.push({ op: "reserve", usd });
      if (spent + usd > cap) return false;
      spent += usd;
      return true;
    },
    async settle(_day, delta) {
      calls.push({ op: "settle", usd: delta });
      spent += delta;
    },
  };
  return { ledger, calls, getSpent: () => spent };
}

const goodContent = JSON.stringify({
  lines: [
    {
      name: "Support bot",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 40000,
      avgInputTokens: 2000,
      avgOutputTokens: 400,
      taskType: "chat",
      qualityRequirement: "good_enough",
      cachePrefixShare: 0.5,
      batchShare: 0,
      inferredFields: ["avgInputTokens"],
    },
  ],
  summary: "Support bot.",
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("intake LLM call: validation, fallback and spend cap", () => {
  it("returns validated lines and settles actual usage against the reserved budget", async () => {
    const { ledger, calls, getSpent } = makeLedger();
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        choices: [{ message: { content: goodContent } }],
        usage: { prompt_tokens: 1500, completion_tokens: 200 },
      }),
    ) as unknown as typeof fetch;

    const out = await runIntake("Support bot on a frontier model, 40k chats a month", { config, ledger, fetchImpl });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.lines).toHaveLength(1);
    expect(out.lines[0].modelId).toBe("gpt-6.3-astra");
    expect(out.lines[0].inferredFields).toEqual(["avgInputTokens"]);

    // Worst-case reservation was made before the call, then settled down to actual cost.
    expect(calls[0].op).toBe("reserve");
    expect(calls[0].usd).toBeGreaterThan(0);
    expect(calls[0].usd).toBeLessThan(0.01);
    expect(calls[1].op).toBe("settle");
    expect(out.usage.costUsd).toBeCloseTo((1500 * 0.1 + 200 * 0.5) / 1e6, 12);
    expect(getSpent()).toBeCloseTo(out.usage.costUsd, 12);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("falls back cleanly when the LLM returns invalid data", async () => {
    const { ledger, getSpent } = makeLedger();
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        choices: [
          {
            message: {
              content: JSON.stringify({
                lines: [
                  {
                    modelId: "not-a-model",
                    requestsPerMonth: 1000,
                    avgInputTokens: 1000,
                    avgOutputTokens: 200,
                    taskType: "chat",
                    qualityRequirement: "good_enough",
                    cachePrefixShare: 0,
                    batchShare: 0,
                  },
                ],
              }),
            },
          },
        ],
        usage: { prompt_tokens: 1500, completion_tokens: 100 },
      }),
    ) as unknown as typeof fetch;

    const out = await runIntake("Some workload", { config, ledger, fetchImpl });
    expect(out.ok).toBe(false);
    if (out.ok) return;
    expect(out.code).toBe("invalid_output");
    expect(out.message).toContain("manual");
    expect(out.errors?.join(" ")).toContain("not in the catalog");
    // Reservation was settled, so budget is not leaked by a bad response.
    expect(getSpent()).toBeLessThan(0.001);
  });

  it("falls back on non-JSON content and on HTTP errors", async () => {
    const { ledger } = makeLedger();
    const badJson = vi.fn(async () =>
      jsonResponse({ choices: [{ message: { content: "I cannot help with that." } }] }),
    ) as unknown as typeof fetch;
    const r1 = await runIntake("Some workload", { config, ledger, fetchImpl: badJson });
    expect(r1.ok).toBe(false);
    if (!r1.ok) expect(r1.code).toBe("invalid_output");

    const httpError = vi.fn(async () => jsonResponse({ error: "boom" }, 500)) as unknown as typeof fetch;
    const r2 = await runIntake("Some workload", { config, ledger, fetchImpl: httpError });
    expect(r2.ok).toBe(false);
    if (!r2.ok) {
      expect(r2.code).toBe("llm_error");
      expect(r2.message).toContain("HTTP 500");
    }
  });

  it("falls back on timeout without calling the model again", async () => {
    const { ledger, getSpent } = makeLedger();
    const timeout = vi.fn(async () => {
      const err = new Error("timed out");
      err.name = "TimeoutError";
      throw err;
    }) as unknown as typeof fetch;
    const out = await runIntake("Some workload", { config, ledger, fetchImpl: timeout });
    expect(out.ok).toBe(false);
    if (!out.ok) {
      expect(out.code).toBe("llm_timeout");
      expect(out.message).toContain("manual");
    }
    expect(timeout).toHaveBeenCalledTimes(1);
    expect(getSpent()).toBeLessThan(0.001);
  });

  it("is disabled with no key and never calls the model", async () => {
    const { ledger, calls } = makeLedger();
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    const out = await runIntake("Some workload", { config: { ...config, apiKey: "" }, ledger, fetchImpl });
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.code).toBe("ai_disabled");
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(calls).toHaveLength(0);
  });

  it("enforces the hard daily spend cap before any call", async () => {
    const maxCall = estimateMaxCallCostUsd(config, "x".repeat(2000));
    // Budget already spent up to the cap minus less than one call.
    const { ledger, calls } = makeLedger(5 - maxCall / 2);
    const fetchImpl = vi.fn() as unknown as typeof fetch;
    const out = await runIntake("x".repeat(2000), { config, ledger, fetchImpl });
    expect(out.ok).toBe(false);
    if (!out.ok) {
      expect(out.code).toBe("daily_cap_reached");
      expect(out.message).toContain("manual form");
    }
    expect(fetchImpl).not.toHaveBeenCalled();
    // Only the rejected reservation attempt happened; nothing was added.
    expect(calls).toEqual([{ op: "reserve", usd: expect.any(Number) }]);
  });

  it("disables reasoning only for OpenRouter", async () => {
    const bodies: Record<string, unknown>[] = [];
    const fetchImpl = vi.fn(async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)));
      return jsonResponse({ choices: [{ message: { content: goodContent } }] });
    }) as unknown as typeof fetch;
    await runIntake("Some workload here", { config, ledger: makeLedger().ledger, fetchImpl });
    await runIntake("Some workload here", {
      config: { ...config, baseUrl: "https://openrouter.ai/api/v1" },
      ledger: makeLedger().ledger,
      fetchImpl,
    });
    expect(bodies[0].reasoning).toBeUndefined();
    expect(bodies[1].reasoning).toEqual({ enabled: false });
  });

  it("keeps the worst-case cost of a 2,000-character request far below one cent", () => {
    expect(estimateMaxCallCostUsd(config, "x".repeat(2000))).toBeLessThan(0.01);
  });
});
