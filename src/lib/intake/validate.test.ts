import { describe, expect, it } from "vitest";
import { parseIntakeContent, validateIntakeOutput } from "./validate";

function validRaw() {
  return {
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
        inferredFields: ["avgInputTokens", "avgOutputTokens", "cachePrefixShare", "qualityRequirement"],
        note: "Token counts and prefix share estimated from 'long system prompt'.",
      },
      {
        name: "Nightly ticket tagging",
        modelId: "gpt-6-luna",
        requestsPerMonth: 200000,
        avgInputTokens: 800,
        avgOutputTokens: 50,
        taskType: "classification",
        qualityRequirement: "cheapest",
        cachePrefixShare: 0,
        batchShare: 1,
        inferredFields: ["avgInputTokens", "avgOutputTokens"],
        note: "Nightly job treated as batch.",
      },
    ],
    summary: "A support chat bot and a nightly classification job.",
  };
}

describe("LLM output validation", () => {
  it("accepts valid LLM output and normalises it into workload lines", () => {
    const res = validateIntakeOutput(validRaw());
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.lines).toHaveLength(2);
    const [first, second] = res.lines;
    expect(first).toMatchObject({
      id: "line-1",
      name: "Support bot",
      providerId: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 40000,
      avgInputTokens: 2000,
      avgOutputTokens: 400,
      taskType: "chat",
      qualityRequirement: "good_enough",
      cachePrefixShare: 0.5,
      batchShare: 0,
    });
    expect(first.inferredFields).toEqual(["avgInputTokens", "avgOutputTokens", "cachePrefixShare", "qualityRequirement"]);
    expect(second).toMatchObject({ id: "line-2", modelId: "gpt-6-luna", taskType: "classification", batchShare: 1 });
    expect(res.summary).toContain("support chat bot");
  });

  it("parses JSON wrapped in markdown fences and accepts API model ids and casing", () => {
    const raw = validRaw();
    raw.lines[0].modelId = "GPT-6.3-ASTRA";
    const res = parseIntakeContent("```json\n" + JSON.stringify(raw) + "\n```");
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.lines[0].modelId).toBe("gpt-6.3-astra");

    const viaApiId = validRaw();
    viaApiId.lines[0].modelId = "deepseek-v4-pro";
    const res2 = validateIntakeOutput(viaApiId);
    expect(res2.ok).toBe(true);
    if (res2.ok) expect(res2.lines[0].providerId).toBe("deepseek");
  });

  it("clamps out-of-range numbers to safe limits and marks them inferred", () => {
    const raw = validRaw();
    raw.lines[0].cachePrefixShare = 1.8;
    raw.lines[0].batchShare = -0.4;
    raw.lines[0].requestsPerMonth = 0;
    raw.lines[0].avgInputTokens = 999_999_999;
    const res = validateIntakeOutput(raw);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const l = res.lines[0];
    expect(l.cachePrefixShare).toBe(1);
    expect(l.batchShare).toBe(0);
    expect(l.requestsPerMonth).toBe(1);
    expect(l.avgInputTokens).toBe(2_000_000);
    expect(l.inferredFields).toEqual(expect.arrayContaining(["cachePrefixShare", "batchShare", "requestsPerMonth", "avgInputTokens"]));
    // Non-integer counts are rounded.
    const raw2 = validRaw();
    raw2.lines[0].requestsPerMonth = 1234.6;
    const res2 = validateIntakeOutput(raw2);
    expect(res2.ok).toBe(true);
    if (res2.ok) expect(Number.isInteger(res2.lines[0].requestsPerMonth)).toBe(true);
  });

  it("rejects unknown models, provider mismatches, bad enums and missing fields", () => {
    const unknown = validRaw() as Record<string, unknown>;
    (unknown.lines as Record<string, unknown>[])[0].modelId = "gpt-4-class";
    const r1 = validateIntakeOutput(unknown);
    expect(r1.ok).toBe(false);
    if (!r1.ok) expect(r1.errors.join(" ")).toContain("not in the catalog");

    const mismatch = validRaw();
    (mismatch.lines[0] as Record<string, unknown>).providerId = "anthropic";
    const r2 = validateIntakeOutput(mismatch);
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.errors.join(" ")).toContain("does not match model");

    const badTask = validRaw() as { lines: Record<string, unknown>[]; summary: string };
    badTask.lines[0].taskType = "translation";
    const r3 = validateIntakeOutput(badTask);
    expect(r3.ok).toBe(false);

    const badQuality = validRaw() as { lines: Record<string, unknown>[]; summary: string };
    badQuality.lines[0].qualityRequirement = "best";
    expect(validateIntakeOutput(badQuality).ok).toBe(false);

    const missing = validRaw() as { lines: Record<string, unknown>[] };
    delete missing.lines[0].avgInputTokens;
    expect(validateIntakeOutput(missing).ok).toBe(false);

    const wrongType = validRaw() as { lines: Record<string, unknown>[] };
    wrongType.lines[0].requestsPerMonth = "40000";
    expect(validateIntakeOutput(wrongType).ok).toBe(false);
  });

  it("rejects non-JSON content, empty lines and too many lines", () => {
    const r1 = parseIntakeContent("Sure! Here is the JSON: { lines: [] }");
    expect(r1.ok).toBe(false);

    const r2 = parseIntakeContent('{"lines": []}');
    expect(r2.ok).toBe(false);

    const raw = validRaw();
    const six = Array.from({ length: 7 }, () => raw.lines[0]);
    const r3 = validateIntakeOutput({ lines: six });
    expect(r3.ok).toBe(false);

    // Unknown extra keys from the model are dropped, not passed through.
    const raw4 = validRaw() as unknown as { lines: Record<string, unknown>[] };
    raw4.lines[0].surprise = "drop me";
    const r4 = validateIntakeOutput(raw4);
    expect(r4.ok).toBe(true);
    if (r4.ok) expect("surprise" in r4.lines[0]).toBe(false);
  });
});
