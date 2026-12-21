/**
 * Daily LLM spend cap. The cap is enforced before every call by reserving the
 * worst-case cost of that call against today's (UTC) budget. Actual usage is
 * settled after the call. No visitor can spend more than LLM_DAILY_CAP_USD per day.
 */
import { INTAKE_MAX_OUTPUT_TOKENS } from "./catalog";
import { intakePromptChars } from "./intake/prompt";

export interface LlmConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  inputPricePerM: number;
  outputPricePerM: number;
  dailyCapUsd: number;
  timeoutMs: number;
}

export interface SpendLedger {
  /** Reserve up to `usd` against `day`. Returns false when that would exceed the cap. */
  reserve(day: string, usd: number, capUsd: number): Promise<boolean>;
  /** Adjust the reservation by `deltaUsd` (negative when actual cost is lower). */
  settle(day: string, deltaUsd: number): Promise<void>;
}

function envNumber(value: string | undefined, fallback: number): number {
  const n = value === undefined || value === "" ? NaN : Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function getLlmConfig(env: Record<string, string | undefined> = process.env): LlmConfig {
  return {
    apiKey: (env.LLM_API_KEY ?? "").trim(),
    baseUrl: (env.LLM_BASE_URL ?? "https://api.openai.com/v1").replace(/\/+$/, ""),
    model: (env.LLM_MODEL ?? "gpt-6-luna").trim(),
    inputPricePerM: envNumber(env.LLM_INPUT_PRICE_PER_M, 0.1),
    outputPricePerM: envNumber(env.LLM_OUTPUT_PRICE_PER_M, 0.5),
    dailyCapUsd: envNumber(env.LLM_DAILY_CAP_USD, 5),
    timeoutMs: 15_000,
  };
}

export function utcDay(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Worst-case USD cost of one intake call. Input tokens are over-estimated at 2 chars/token. */
export function estimateMaxCallCostUsd(config: LlmConfig, text: string): number {
  const maxInputTokens = Math.ceil(intakePromptChars(text) / 2) + 64;
  const cost =
    (maxInputTokens * config.inputPricePerM + INTAKE_MAX_OUTPUT_TOKENS * config.outputPricePerM) / 1_000_000;
  return Math.ceil(cost * 1_000_000) / 1_000_000;
}

/** USD cost of one call from actual usage, or the worst case when usage is missing. */
export function actualCallCostUsd(
  config: LlmConfig,
  usage: { promptTokens?: number; completionTokens?: number } | null,
  fallbackMaxUsd: number,
): number {
  if (!usage || typeof usage.promptTokens !== "number" || typeof usage.completionTokens !== "number") {
    return fallbackMaxUsd;
  }
  return (
    (usage.promptTokens * config.inputPricePerM + usage.completionTokens * config.outputPricePerM) / 1_000_000
  );
}
