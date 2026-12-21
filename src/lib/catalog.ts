/**
 * Model catalog, list prices and quality-tier placements.
 *
 * Every price is USD per 1M tokens from an official provider pricing page,
 * checked on PRICE_CHECKED_ON. See PRICING_SOURCES.md and MODEL_TIERS.md.
 */

export const PRICE_CHECKED_ON = "2026-12-21";

export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type ModelSlot = "flagship" | "mid" | "smallest";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

export type Tier = "frontier" | "mid" | "budget";

export type QualityRequirement = "frontier" | "good_enough" | "cheapest";

export const PROVIDER_IDS: ProviderId[] = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
];

export const TASK_TYPES: TaskType[] = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
];

export const TIERS: Tier[] = ["frontier", "mid", "budget"];

export const QUALITY_REQUIREMENTS: QualityRequirement[] = [
  "frontier",
  "good_enough",
  "cheapest",
];

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat assistant",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

export const TIER_LABELS: Record<Tier, string> = {
  frontier: "Frontier",
  mid: "Mid",
  budget: "Budget",
};

/** Minimum quality tier rank allowed for each requirement. */
export const TIER_RANK: Record<Tier, number> = { frontier: 3, mid: 2, budget: 1 };

export const MIN_TIER_RANK: Record<QualityRequirement, number> = {
  frontier: TIER_RANK.frontier,
  good_enough: TIER_RANK.mid,
  cheapest: TIER_RANK.budget,
};

export interface ProviderInfo {
  id: ProviderId;
  name: string;
  pricingUrl: string;
  /** Set when the provider does not offer three distinct self-serve models. */
  lineupNote?: string;
}

export const PROVIDERS: Record<ProviderId, ProviderInfo> = {
  openai: {
    id: "openai",
    name: "OpenAI",
    pricingUrl: "https://developers.openai.com/api/docs/pricing",
  },
  anthropic: {
    id: "anthropic",
    name: "Anthropic",
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  google: {
    id: "google",
    name: "Google (Gemini)",
    pricingUrl: "https://aistudio.google.com/docs/pricing",
  },
  mistral: {
    id: "mistral",
    name: "Mistral AI",
    pricingUrl: "https://docs.mistral.ai/inference/pricing",
  },
  deepseek: {
    id: "deepseek",
    name: "DeepSeek",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    lineupNote:
      "DeepSeek publishes two text models. deepseek-flash fills both the mid and smallest slot.",
  },
  groq: {
    id: "groq",
    name: "Groq (open-weight)",
    pricingUrl: "https://console.groq.com/docs/models",
    lineupNote:
      "Groq's self-serve open-weight text models are gpt-oss-120b and gpt-oss-20b; Llama 3.x is Enterprise (contact sales), so gpt-oss-20b fills both the mid and smallest slot.",
  },
};

export interface Rates {
  /** Standard input price, USD per 1M tokens. */
  input: number;
  /** Standard output price, USD per 1M tokens. */
  output: number;
  /** Cache read (hit) price, USD per 1M tokens. null = no published cache price. */
  cacheRead: number | null;
  /** Cache write price for the default TTL, USD per 1M tokens. 0 = no write fee. */
  cacheWrite: number | null;
  /** Multiplier applied to prices for batch requests. 1 = no batch discount. */
  batchFactor: number;
}

export interface ModelInfo {
  id: string;
  apiId: string;
  name: string;
  providerId: ProviderId;
  slots: ModelSlot[];
  summary: string;
  rates: Rates;
  /** Applied instead of `rates` when the average input prompt exceeds the threshold. */
  longContext?: { thresholdInputTokens: number; rates: Rates };
  /** False when the provider bills batch tokens at the batch rate regardless of cache status. */
  cacheStacksWithBatch: boolean;
  /** Cached prefix must be at least this many tokens for a cache hit to be possible. */
  minCacheTokens: number;
  /** Temporary pricing or timing note shown with the model. */
  priceNote?: string;
  pricingUrl: string;
  pricedOn: string;
}

const OPENAI_URL = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC_URL = "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE_URL = "https://aistudio.google.com/docs/pricing";
const MISTRAL_URL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK_URL = "https://api-docs.deepseek.com/quick_start/pricing";
const GROQ_URL = "https://console.groq.com/docs/models";

function model(m: Omit<ModelInfo, "pricedOn" | "minCacheTokens" | "cacheStacksWithBatch"> & Partial<Pick<ModelInfo, "pricedOn" | "minCacheTokens" | "cacheStacksWithBatch">>): ModelInfo {
  return { pricedOn: PRICE_CHECKED_ON, minCacheTokens: 1024, cacheStacksWithBatch: true, ...m };
}

export const MODELS: ModelInfo[] = [
  // ---------------- OpenAI ----------------
  model({
    id: "gpt-6.3-astra",
    apiId: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    providerId: "openai",
    slots: ["flagship"],
    summary: "OpenAI's frontier reasoning and coding model (released 11 Dec 2026).",
    rates: { input: 8, output: 40, cacheRead: 0.4, cacheWrite: 10, batchFactor: 0.5 },
    longContext: {
      thresholdInputTokens: 272_000,
      rates: { input: 16, output: 60, cacheRead: 0.8, cacheWrite: 20, batchFactor: 0.5 },
    },
    pricingUrl: OPENAI_URL,
  }),
  model({
    id: "gpt-6.2-sol",
    apiId: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    providerId: "openai",
    slots: ["mid"],
    summary: "OpenAI's everyday production model for coding and agent workflows.",
    rates: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5, batchFactor: 0.5 },
    longContext: {
      thresholdInputTokens: 272_000,
      rates: { input: 4, output: 15, cacheRead: 0.2, cacheWrite: 5, batchFactor: 0.5 },
    },
    pricingUrl: OPENAI_URL,
  }),
  model({
    id: "gpt-6.1-terra",
    apiId: "gpt-6.1-terra",
    name: "GPT-6.1 Terra",
    providerId: "openai",
    slots: ["mid"],
    summary: "Lower-cost mid-tier GPT-6 model with a 95% cached-input discount.",
    rates: { input: 1, output: 5, cacheRead: 0.05, cacheWrite: 1.25, batchFactor: 0.5 },
    longContext: {
      thresholdInputTokens: 272_000,
      rates: { input: 2, output: 7.5, cacheRead: 0.1, cacheWrite: 2.5, batchFactor: 0.5 },
    },
    pricingUrl: OPENAI_URL,
  }),
  model({
    id: "gpt-6-luna",
    apiId: "gpt-6-luna",
    name: "GPT-6 Luna",
    providerId: "openai",
    slots: ["smallest"],
    summary: "OpenAI's smallest and cheapest current model, built for high volume.",
    rates: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125, batchFactor: 0.5 },
    longContext: {
      thresholdInputTokens: 272_000,
      rates: { input: 0.2, output: 0.75, cacheRead: 0.02, cacheWrite: 0.25, batchFactor: 0.5 },
    },
    pricingUrl: OPENAI_URL,
  }),

  // ---------------- Anthropic ----------------
  model({
    id: "claude-fable-5.2",
    apiId: "claude-fable-5.2",
    name: "Claude Fable 5.2",
    providerId: "anthropic",
    slots: ["flagship"],
    summary: "Anthropic's top reasoning and long-horizon agent model.",
    rates: { input: 8, output: 40, cacheRead: 0.2, cacheWrite: 10, batchFactor: 0.5 },
    pricingUrl: ANTHROPIC_URL,
  }),
  model({
    id: "claude-opus-5.5",
    apiId: "claude-opus-5.5",
    name: "Claude Opus 5.5",
    providerId: "anthropic",
    slots: ["flagship"],
    summary: "Frontier Claude model for long-running coding and knowledge work.",
    rates: { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5, batchFactor: 0.5 },
    pricingUrl: ANTHROPIC_URL,
  }),
  model({
    id: "claude-sonnet-5.5",
    apiId: "claude-sonnet-5.5",
    name: "Claude Sonnet 5.5",
    providerId: "anthropic",
    slots: ["mid"],
    summary: "Anthropic's mid-tier model: frontier-adjacent quality at half the price.",
    rates: { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5, batchFactor: 0.5 },
    pricingUrl: ANTHROPIC_URL,
  }),
  model({
    id: "claude-haiku-5.5",
    apiId: "claude-haiku-5.5",
    name: "Claude Haiku 5.5",
    providerId: "anthropic",
    slots: ["smallest"],
    summary: "Anthropic's fastest, cheapest model. Prices rise 5x above 100K-token prompts.",
    rates: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125, batchFactor: 0.5 },
    longContext: {
      thresholdInputTokens: 100_000,
      rates: { input: 0.5, output: 2.5, cacheRead: 0.05, cacheWrite: 0.625, batchFactor: 0.5 },
    },
    pricingUrl: ANTHROPIC_URL,
  }),

  // ---------------- Google (Gemini) ----------------
  model({
    id: "gemini-4-carbon",
    apiId: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    providerId: "google",
    slots: ["flagship"],
    summary: "Google's most capable reasoning model. Implicit caching only; no cache write fee.",
    rates: { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 0, batchFactor: 0.5 },
    pricingUrl: GOOGLE_URL,
  }),
  model({
    id: "gemini-4-neon",
    apiId: "gemini-4-neon",
    name: "Gemini 4 Neon",
    providerId: "google",
    slots: ["flagship"],
    summary: "Google's strongest coding and agentic model at $3 / $15.",
    rates: { input: 3, output: 15, cacheRead: 0.15, cacheWrite: 0, batchFactor: 0.5 },
    pricingUrl: GOOGLE_URL,
  }),
  model({
    id: "gemini-4-hydrogen",
    apiId: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    providerId: "google",
    slots: ["mid"],
    summary: "Mid-priced Gemini 4 model with top GPQA Diamond scores and implicit caching.",
    rates: { input: 1.5, output: 7.5, cacheRead: 0.075, cacheWrite: 0, batchFactor: 0.5 },
    pricingUrl: GOOGLE_URL,
  }),
  model({
    id: "gemini-3.5-flash-lite",
    apiId: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    providerId: "google",
    slots: ["smallest"],
    summary: "Google's smallest paid model, built for high-throughput simple tasks.",
    rates: { input: 0.3, output: 2.5, cacheRead: 0.03, cacheWrite: 0, batchFactor: 0.5 },
    pricingUrl: GOOGLE_URL,
  }),

  // ---------------- Mistral AI ----------------
  model({
    id: "mistral-large-4",
    apiId: "mistral-large-4-0",
    name: "Mistral Large 4",
    providerId: "mistral",
    slots: ["flagship"],
    summary: "Mistral's flagship open-weight model at $0.70 / $2.10 with 90% off cached input.",
    rates: { input: 0.7, output: 2.1, cacheRead: 0.07, cacheWrite: 0, batchFactor: 0.5 },
    pricingUrl: MISTRAL_URL,
  }),
  model({
    id: "mistral-small-4",
    apiId: "mistral-small-4-0-26-03",
    name: "Mistral Small 4",
    providerId: "mistral",
    slots: ["mid"],
    summary: "Mistral's mid-tier open-weight model. No published cached-input price.",
    rates: { input: 0.15, output: 0.6, cacheRead: null, cacheWrite: null, batchFactor: 0.5 },
    pricingUrl: MISTRAL_URL,
  }),
  model({
    id: "ministral-3-8b",
    apiId: "ministral-3-8b-25-12",
    name: "Ministral 3 8B",
    providerId: "mistral",
    slots: ["smallest"],
    summary: "Mistral's smallest edge-class model, $0.15 in and $0.15 out.",
    rates: { input: 0.15, output: 0.15, cacheRead: null, cacheWrite: null, batchFactor: 0.5 },
    pricingUrl: MISTRAL_URL,
  }),

  // ---------------- DeepSeek ----------------
  model({
    id: "deepseek-v4-pro",
    apiId: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    providerId: "deepseek",
    slots: ["flagship"],
    summary: "DeepSeek's flagship reasoning model. Peak-hour prices shown; off-peak is 50% lower.",
    rates: { input: 1.32, output: 3.96, cacheRead: 0.044, cacheWrite: 0, batchFactor: 1 },
    priceNote: "Off-peak rates (outside 01:00–04:00 and 06:00–10:00 UTC, Mon–Fri) are half these prices. No batch discount.",
    pricingUrl: DEEPSEEK_URL,
  }),
  model({
    id: "deepseek-flash",
    apiId: "deepseek-flash",
    name: "DeepSeek V4.1 Flash",
    providerId: "deepseek",
    slots: ["mid", "smallest"],
    summary: "DeepSeek's low-cost model (V4.1-Flash-1214), the strongest open-weight value tier. Peak prices shown.",
    rates: { input: 0.3, output: 1.2, cacheRead: 0.006, cacheWrite: 0, batchFactor: 1 },
    priceNote: "Off-peak rates are half these prices. No batch discount.",
    pricingUrl: DEEPSEEK_URL,
  }),

  // ---------------- Groq (open-weight) ----------------
  model({
    id: "gpt-oss-120b",
    apiId: "openai/gpt-oss-120b",
    name: "GPT-OSS 120B (Groq)",
    providerId: "groq",
    slots: ["flagship"],
    summary: "OpenAI's open-weight 120B model on Groq's fast inference. Automatic caching, batch does not stack with cache.",
    rates: { input: 0.33, output: 0.71, cacheRead: 0.165, cacheWrite: 0, batchFactor: 0.5 },
    cacheStacksWithBatch: false,
    pricingUrl: GROQ_URL,
  }),
  model({
    id: "gpt-oss-20b",
    apiId: "openai/gpt-oss-20b",
    name: "GPT-OSS 20B (Groq)",
    providerId: "groq",
    slots: ["mid", "smallest"],
    summary: "Small open-weight model on Groq, built for very high throughput.",
    rates: { input: 0.17, output: 0.36, cacheRead: 0.085, cacheWrite: 0, batchFactor: 0.5 },
    cacheStacksWithBatch: false,
    pricingUrl: GROQ_URL,
  }),
];

export const MODEL_BY_ID: Record<string, ModelInfo> = Object.fromEntries(
  MODELS.map((m) => [m.id, m]),
);

export function getModel(id: string): ModelInfo | undefined {
  return MODEL_BY_ID[id];
}

export function modelsByProvider(providerId: ProviderId): ModelInfo[] {
  return MODELS.filter((m) => m.providerId === providerId);
}

/** Find a catalog model by id or API id, case-insensitive. */
export function findModelLoose(value: string): ModelInfo | undefined {
  const needle = value.trim().toLowerCase();
  return MODELS.find(
    (m) => m.id.toLowerCase() === needle || m.apiId.toLowerCase() === needle,
  );
}

// ---------------------------------------------------------------------------
// Quality tiers per task type
// ---------------------------------------------------------------------------

export interface TierPlacement {
  modelId: string;
  tier: Tier;
  /** Short benchmark statement that justifies the placement. */
  evidence: string;
  /** Public benchmark, leaderboard or provider doc URL. */
  sourceUrl: string;
}

const SRC = {
  rank: "https://llmsranked.com/leaderboard/",
  tb: "https://www.vals.ai/benchmarks/terminal-bench-4-1",
  benchlm: "https://benchlm.ai/coding",
  gpqa: "https://www.benchleader.com/benchmarks/gpqa_diamond",
  gpqaLLM: "https://llmleaderboard.com/benchmarks/gpqa-diamond",
  swe: "https://llmleaderboard.com/benchmarks/swe-bench-verified",
  oss120: "https://llmbenchmark.ai/models/gpt-oss-120b",
  mistralMinistral: "https://docs.mistral.ai/models/ministral-3-8b-25-12",
} as const;

/** Default evidence for a model, used when a task has no specific override. */
const EVIDENCE: Record<string, { text: string; url: string }> = {
  "claude-fable-5.2": { text: "LLMs Ranked intelligence 65 (#1 of 51), LMArena 1502", url: SRC.rank },
  "gpt-6.3-astra": { text: "LLMs Ranked intelligence 64 (#2), GPQA Diamond 96.5%", url: SRC.gpqa },
  "gemini-4-neon": { text: "LLMs Ranked intelligence 62 (#3), LMArena 1512, coding 52.7", url: SRC.rank },
  "gemini-4-carbon": { text: "LLMs Ranked intelligence 60, LMArena 1527, GPQA Diamond 96.5%", url: SRC.gpqa },
  "claude-opus-5.5": { text: "LLMs Ranked intelligence 59, LMArena 1507, coding 51.8", url: SRC.rank },
  "gpt-6.2-sol": { text: "LLMs Ranked intelligence 57, GPQA Diamond 96.2%", url: SRC.rank },
  "claude-sonnet-5.5": { text: "LLMs Ranked intelligence 55, LMArena 1473, coding 51.2", url: SRC.rank },
  "gemini-4-hydrogen": { text: "LLMs Ranked intelligence 54, LMArena 1490, GPQA Diamond 96.8% (#1 tie)", url: SRC.gpqa },
  "gpt-6.1-terra": { text: "LLMs Ranked intelligence 51, LMArena 1474, GPQA Diamond 94.3%", url: SRC.rank },
  "deepseek-flash": { text: "LLMs Ranked intelligence 41 for DeepSeek V4.1 Flash (1214); BenchLM coding 86", url: SRC.rank },
  "claude-haiku-5.5": { text: "LLMs Ranked intelligence 37, LMArena 1421, coding 34.3", url: SRC.rank },
  "gpt-6-luna": { text: "LLMs Ranked intelligence 28, LMArena 1443, GPQA Diamond 90.5%", url: SRC.rank },
  "mistral-large-4": { text: "LLMs Ranked intelligence 26, LMArena 1424, GPQA Diamond 90.2%", url: SRC.rank },
  "deepseek-v4-pro": { text: "LLMs Ranked GPQA Diamond 91.7%, LMArena 1464; SWE-bench Verified 80.6% (V4 Pro build)", url: SRC.swe },
  "mistral-small-4": { text: "GPQA Diamond 76.9% on the independent Artificial Analysis evaluation", url: SRC.gpqaLLM },
  "gemini-3.5-flash-lite": { text: "LLMs Ranked intelligence 12, LMArena 1455", url: SRC.rank },
  "ministral-3-8b": { text: "Mistral's smallest model; no independent benchmark row found, placed budget by provider positioning and price", url: SRC.mistralMinistral },
  "gpt-oss-120b": { text: "GPQA Diamond 78.2% (independent AA evaluation); LLMs Ranked intelligence 4, LMArena 1352", url: SRC.gpqaLLM },
  "gpt-oss-20b": { text: "GPQA Diamond 68.8% (independent AA evaluation)", url: SRC.gpqaLLM },
};

/** Task-specific evidence that is stronger than the default. */
const TASK_EVIDENCE: Partial<Record<TaskType, Record<string, { text: string; url: string }>>> = {
  code: {
    "gpt-6.3-astra": { text: "Vals AI Terminal-Bench 4.1 71.7% (#1); BenchLM coding 96.3 (#1)", url: SRC.tb },
    "claude-fable-5.2": { text: "Vals AI Terminal-Bench 4.1 66.2% (#2); BenchLM coding 92.2", url: SRC.tb },
    "gemini-4-neon": { text: "BenchLM coding 92.7 (#2); Vals AI Terminal-Bench 4.1 63.6%", url: SRC.benchlm },
    "gemini-4-carbon": { text: "Vals AI Terminal-Bench 4.1 64.1%; BenchLM coding 92.2", url: SRC.tb },
    "claude-opus-5.5": { text: "Vals AI Terminal-Bench 4.1 62.1%; BenchLM coding 87.7", url: SRC.tb },
    "claude-sonnet-5.5": { text: "Vals AI Terminal-Bench 4.1 63.6%; BenchLM coding 86.1", url: SRC.tb },
    "gpt-6.2-sol": { text: "Vals AI Terminal-Bench 4.1 58.1%; BenchLM coding 81.9", url: SRC.tb },
    "deepseek-flash": { text: "BenchLM coding 86 for DeepSeek V4.1 Flash 1214", url: SRC.benchlm },
    "gpt-6.1-terra": { text: "BenchLM coding 80.6", url: SRC.benchlm },
    "deepseek-v4-pro": { text: "SWE-bench Verified 80.6% (DeepSeek V4 Pro build)", url: SRC.swe },
    "gemini-4-hydrogen": { text: "Vals AI Terminal-Bench 4.1 top-12 finish; LLMs Ranked coding 45.4", url: SRC.tb },
    "mistral-large-4": { text: "LLMs Ranked coding 18.9, intelligence 26", url: SRC.rank },
    "gpt-oss-120b": { text: "SWE-bench Verified 33.6% (Vals AI, mini-SWE-agent)", url: SRC.oss120 },
  },
  agentic: {
    "gpt-6.3-astra": { text: "Vals AI Terminal-Bench 4.1 71.7% (#1)", url: SRC.tb },
    "claude-fable-5.2": { text: "Vals AI Terminal-Bench 4.1 66.2% (#2)", url: SRC.tb },
    "gemini-4-carbon": { text: "Vals AI Terminal-Bench 4.1 64.1% (#4)", url: SRC.tb },
    "gemini-4-neon": { text: "Vals AI Terminal-Bench 4.1 63.6% (#6)", url: SRC.tb },
    "claude-opus-5.5": { text: "Vals AI Terminal-Bench 4.1 62.1% (#8)", url: SRC.tb },
    "claude-sonnet-5.5": { text: "Vals AI Terminal-Bench 4.1 63.6% (#7)", url: SRC.tb },
    "gpt-6.2-sol": { text: "Vals AI Terminal-Bench 4.1 58.1% (#9)", url: SRC.tb },
    "deepseek-flash": { text: "LLMs Ranked intelligence 41 (V4.1 Flash 1214); DeepSeek reports Terminal-Bench 4.1 61.1", url: SRC.rank },
    "gemini-4-hydrogen": { text: "Vals AI Terminal-Bench 4.1 top-12 finish", url: SRC.tb },
    "deepseek-v4-pro": { text: "SWE-bench Verified 80.6% (DeepSeek V4 Pro build)", url: SRC.swe },
  },
};

const PLACEMENTS_BY_TASK: Record<TaskType, Record<Tier, string[]>> = {
  chat: {
    frontier: ["claude-fable-5.2", "gpt-6.3-astra", "gemini-4-neon", "gemini-4-carbon", "claude-opus-5.5"],
    mid: ["gpt-6.2-sol", "claude-sonnet-5.5", "gemini-4-hydrogen", "gpt-6.1-terra", "deepseek-flash", "mistral-large-4"],
    budget: ["gpt-6-luna", "claude-haiku-5.5", "gemini-3.5-flash-lite", "mistral-small-4", "ministral-3-8b", "deepseek-v4-pro", "gpt-oss-120b", "gpt-oss-20b"],
  },
  classification: {
    frontier: ["claude-fable-5.2", "gpt-6.3-astra", "gemini-4-neon", "gemini-4-carbon", "claude-opus-5.5"],
    mid: ["gpt-6.2-sol", "claude-sonnet-5.5", "gemini-4-hydrogen", "gpt-6.1-terra", "deepseek-flash", "deepseek-v4-pro", "mistral-large-4"],
    budget: ["gpt-6-luna", "claude-haiku-5.5", "gemini-3.5-flash-lite", "mistral-small-4", "ministral-3-8b", "gpt-oss-120b", "gpt-oss-20b"],
  },
  summarisation: {
    frontier: ["claude-fable-5.2", "gpt-6.3-astra", "gemini-4-neon", "gemini-4-carbon", "claude-opus-5.5"],
    mid: ["gpt-6.2-sol", "claude-sonnet-5.5", "gemini-4-hydrogen", "gpt-6.1-terra", "deepseek-flash", "deepseek-v4-pro", "mistral-large-4"],
    budget: ["gpt-6-luna", "claude-haiku-5.5", "gemini-3.5-flash-lite", "mistral-small-4", "ministral-3-8b", "gpt-oss-120b", "gpt-oss-20b"],
  },
  code: {
    frontier: ["gpt-6.3-astra", "claude-fable-5.2", "gemini-4-neon", "gemini-4-carbon", "claude-opus-5.5"],
    mid: ["claude-sonnet-5.5", "gpt-6.2-sol", "deepseek-flash", "gpt-6.1-terra", "deepseek-v4-pro", "gemini-4-hydrogen", "mistral-large-4"],
    budget: ["gpt-6-luna", "claude-haiku-5.5", "gemini-3.5-flash-lite", "mistral-small-4", "ministral-3-8b", "gpt-oss-120b", "gpt-oss-20b"],
  },
  rag: {
    frontier: ["claude-fable-5.2", "gpt-6.3-astra", "gemini-4-neon", "gemini-4-carbon", "claude-opus-5.5"],
    mid: ["gpt-6.2-sol", "claude-sonnet-5.5", "gemini-4-hydrogen", "gpt-6.1-terra", "deepseek-flash", "deepseek-v4-pro", "mistral-large-4"],
    budget: ["gpt-6-luna", "claude-haiku-5.5", "gemini-3.5-flash-lite", "mistral-small-4", "ministral-3-8b", "gpt-oss-120b", "gpt-oss-20b"],
  },
  agentic: {
    frontier: ["gpt-6.3-astra", "claude-fable-5.2", "gemini-4-carbon", "gemini-4-neon", "claude-opus-5.5"],
    mid: ["claude-sonnet-5.5", "gpt-6.2-sol", "deepseek-flash", "gemini-4-hydrogen", "gpt-6.1-terra", "deepseek-v4-pro", "mistral-large-4"],
    budget: ["gpt-6-luna", "claude-haiku-5.5", "gemini-3.5-flash-lite", "mistral-small-4", "ministral-3-8b", "gpt-oss-120b", "gpt-oss-20b"],
  },
};

function buildPlacements(): Record<TaskType, TierPlacement[]> {
  const out = {} as Record<TaskType, TierPlacement[]>;
  for (const task of TASK_TYPES) {
    out[task] = [];
    for (const tier of TIERS) {
      for (const modelId of PLACEMENTS_BY_TASK[task][tier]) {
        const m = MODEL_BY_ID[modelId];
        if (!m) throw new Error(`Unknown model in placements: ${modelId}`);
        const ev = TASK_EVIDENCE[task]?.[modelId] ?? EVIDENCE[modelId];
        if (!ev) throw new Error(`Missing evidence for ${modelId}`);
        out[task].push({ modelId, tier, evidence: ev.text, sourceUrl: ev.url });
      }
    }
  }
  return out;
}

export const TIER_PLACEMENTS: Record<TaskType, TierPlacement[]> = buildPlacements();

export function placementsFor(task: TaskType): TierPlacement[] {
  return TIER_PLACEMENTS[task];
}

export function placementFor(task: TaskType, modelId: string): TierPlacement | undefined {
  return TIER_PLACEMENTS[task].find((p) => p.modelId === modelId);
}

// ---------------------------------------------------------------------------
// Routing split: share of "easy" requests sent to a small model
// ---------------------------------------------------------------------------

export interface RoutingRule {
  share: number;
  easyLabel: string;
  why: string;
}

export const ROUTING_RULES: Record<TaskType, RoutingRule> = {
  chat: {
    share: 0.35,
    easyLabel: "short, low-stakes turns (greetings, FAQs, small talk)",
    why: "About a third of chat turns need no deep reasoning; the rest stay on the stronger model.",
  },
  classification: {
    share: 0.4,
    easyLabel: "clear, high-confidence items",
    why: "Most items are unambiguous; low-confidence items stay on the stronger model.",
  },
  summarisation: {
    share: 0.25,
    easyLabel: "short, routine documents",
    why: "Routine short documents summarise well on a small model; long or sensitive ones stay.",
  },
  rag: {
    share: 0.25,
    easyLabel: "answers found in one retrieved passage",
    why: "Single-passage questions are easy; multi-hop and low-retrieval-score questions stay.",
  },
  code: {
    share: 0.15,
    easyLabel: "boilerplate snippets and test scaffolding",
    why: "Only simple, well-specified snippets are routed; design and debugging stay.",
  },
  agentic: {
    share: 0.1,
    easyLabel: "single-step tool calls",
    why: "Only simple one-step tool calls are routed; planning and multi-step loops stay.",
  },
};

/** Flat committed-capacity discount offered by Meterline on optimised list spend. */
export const COMMITTED_DISCOUNT = 0.2;

/**
 * Share of cached-prefix tokens charged at the cache-write price each request.
 * The rest are reads. Represents one write per ten requests in a warm cache window.
 */
export const CACHE_WRITE_SHARE = 0.1;

/** Prompt overhead (tokens) added when estimating the intake LLM call cost. */
export const INTAKE_MAX_OUTPUT_TOKENS = 1200;
