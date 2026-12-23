import { actualCallCostUsd, estimateMaxCallCostUsd, getLlmConfig, utcDay, type LlmConfig, type SpendLedger } from "../spend";
import { INTAKE_MAX_OUTPUT_TOKENS } from "../catalog";
import { INTAKE_SYSTEM_PROMPT, buildIntakeUserPrompt } from "./prompt";
import { parseIntakeContent, type ExtractedLine } from "./validate";

export const MAX_INTAKE_CHARS = 2000;

export type IntakeOutcome =
  | {
      ok: true;
      lines: ExtractedLine[];
      summary: string;
      usage: { inputTokens: number; outputTokens: number; costUsd: number };
    }
  | {
      ok: false;
      code: "ai_disabled" | "daily_cap_reached" | "llm_error" | "llm_timeout" | "invalid_output";
      message: string;
      errors?: string[];
    };

export interface RunIntakeDeps {
  config?: LlmConfig;
  ledger: SpendLedger;
  fetchImpl?: typeof fetch;
  now?: () => Date;
}

const COPY = {
  ai_disabled:
    "AI intake is turned off on this server (no LLM key is set). Fill in the workload manually below.",
  daily_cap_reached:
    "The daily AI budget for this tool is used up, so plain-English intake is paused until tomorrow (UTC). The manual form below works as normal.",
  llm_error: "The AI intake service did not answer. Fill in the workload manually below.",
  llm_timeout: "The AI intake service timed out. Fill in the workload manually below.",
  invalid_output: "The AI intake returned data we could not use. Fill in the workload manually below.",
} as const;

/**
 * Turn free text into workload lines. Falls back cleanly on every failure mode.
 * The only LLM call in the product. Cost math never happens here.
 */
export async function runIntake(text: string, deps: RunIntakeDeps): Promise<IntakeOutcome> {
  const config = deps.config ?? getLlmConfig();
  const fetchImpl = deps.fetchImpl ?? fetch;
  const now = deps.now ?? (() => new Date());

  if (!config.apiKey) {
    return { ok: false, code: "ai_disabled", message: COPY.ai_disabled };
  }

  const day = utcDay(now());
  const reservedUsd = estimateMaxCallCostUsd(config, text);
  const allowed = await deps.ledger.reserve(day, reservedUsd, config.dailyCapUsd);
  if (!allowed) {
    return { ok: false, code: "daily_cap_reached", message: COPY.daily_cap_reached };
  }

  let settled = false;
  const settle = async (costUsd: number) => {
    if (settled) return;
    settled = true;
    await deps.ledger.settle(day, costUsd - reservedUsd);
  };

  let content = "";
  let usage: { promptTokens?: number; completionTokens?: number } | null = null;

  try {
    const res = await fetchImpl(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: "system", content: INTAKE_SYSTEM_PROMPT },
          { role: "user", content: buildIntakeUserPrompt(text) },
        ],
        temperature: 0,
        max_tokens: INTAKE_MAX_OUTPUT_TOKENS,
        response_format: { type: "json_object" },
        // OpenRouter-only field (OpenAI rejects unknown params); reasoning models blow the 15s timeout otherwise.
        ...(config.baseUrl.includes("openrouter.ai") && { reasoning: { enabled: false } }),
      }),
      signal: AbortSignal.timeout(config.timeoutMs),
    });

    if (!res.ok) {
      await settle(reservedUsd);
      return { ok: false, code: "llm_error", message: `${COPY.llm_error} (HTTP ${res.status})` };
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    content = data.choices?.[0]?.message?.content ?? "";
    if (data.usage) {
      usage = { promptTokens: data.usage.prompt_tokens, completionTokens: data.usage.completion_tokens };
    }
  } catch (err) {
    const name = (err as { name?: string })?.name;
    await settle(reservedUsd);
    if (name === "TimeoutError" || name === "AbortError") {
      return { ok: false, code: "llm_timeout", message: COPY.llm_timeout };
    }
    return { ok: false, code: "llm_error", message: COPY.llm_error };
  }

  const costUsd = actualCallCostUsd(config, usage, reservedUsd);
  // Never settle above the reservation, so the hard cap cannot be exceeded.
  await settle(Math.min(costUsd, reservedUsd));

  const parsed = parseIntakeContent(content);
  if (!parsed.ok) {
    return {
      ok: false,
      code: "invalid_output",
      message: COPY.invalid_output,
      errors: parsed.errors,
    };
  }

  return {
    ok: true,
    lines: parsed.lines,
    summary: parsed.summary,
    usage: {
      inputTokens: usage?.promptTokens ?? Math.ceil((INTAKE_SYSTEM_PROMPT.length + buildIntakeUserPrompt(text).length) / 4),
      outputTokens: usage?.completionTokens ?? 0,
      costUsd,
    },
  };
}
