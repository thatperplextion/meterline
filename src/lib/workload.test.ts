import { describe, expect, it } from "vitest";
import { validateWorkloadLines } from "./workload";

describe("workload validation", () => {
  it("accepts a valid line and clamps numbers into range", () => {
    const res = validateWorkloadLines({
      lines: [
        {
          id: "line-1",
          name: "  Support bot ",
          modelId: "gpt-6.3-astra",
          providerId: "openai",
          requestsPerMonth: 40000.4,
          avgInputTokens: 2000,
          avgOutputTokens: 400,
          taskType: "chat",
          qualityRequirement: "good_enough",
          cachePrefixShare: 1.5,
          batchShare: -1,
        },
      ],
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.lines[0]).toMatchObject({
      name: "Support bot",
      requestsPerMonth: 40000,
      cachePrefixShare: 1,
      batchShare: 0,
    });
  });

  it("rejects empty workloads, missing fields and non-numeric values", () => {
    expect(validateWorkloadLines({ lines: [] }).ok).toBe(false);
    expect(validateWorkloadLines(null).ok).toBe(false);
    const missing = validateWorkloadLines({
      lines: [{ name: "x", modelId: "gpt-6.3-astra", requestsPerMonth: 10, avgInputTokens: 10, avgOutputTokens: 10, taskType: "chat", qualityRequirement: "cheapest", cachePrefixShare: 0 }],
    });
    expect(missing.ok).toBe(false);
    const wrong = validateWorkloadLines({
      lines: [{ name: "x", modelId: "gpt-6.3-astra", requestsPerMonth: "10", avgInputTokens: 10, avgOutputTokens: 10, taskType: "chat", qualityRequirement: "cheapest", cachePrefixShare: 0, batchShare: 0 }],
    });
    expect(wrong.ok).toBe(false);
  });

  it("rejects models outside the catalog and task types or requirements outside the enums", () => {
    const base = {
      name: "x",
      providerId: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 10,
      avgInputTokens: 100,
      avgOutputTokens: 10,
      taskType: "chat",
      qualityRequirement: "cheapest",
      cachePrefixShare: 0,
      batchShare: 0,
    };
    expect(validateWorkloadLines({ lines: [{ ...base, modelId: "gpt-4-class" }] }).ok).toBe(false);
    expect(validateWorkloadLines({ lines: [{ ...base, taskType: "translation" }] }).ok).toBe(false);
    expect(validateWorkloadLines({ lines: [{ ...base, qualityRequirement: "best" }] }).ok).toBe(false);
    // A valid payload gets its provider from the catalog, not from the client.
    const ok = validateWorkloadLines({ lines: [{ ...base, providerId: "anthropic" }] });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.lines[0].providerId).toBe("openai");
  });
});
