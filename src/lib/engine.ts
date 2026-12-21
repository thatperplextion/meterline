/**
 * Deterministic cost engine. No LLM, no randomness, no network.
 *
 * Lever order (each lever acts only on what the previous levers left behind):
 *   1. Downgrade  - compare list-price cost, switch to the cheapest eligible model
 *   2. Caching    - apply cache read/write pricing to the repeated prefix of input
 *   3. Batch      - apply batch prices to the share of requests that can wait
 *   4. Routing    - send the easy share of the remaining requests to a small model
 *   5. Committed  - Meterline flat 20% off the optimised list-price spend
 */
import {
  CACHE_WRITE_SHARE,
  COMMITTED_DISCOUNT,
  MIN_TIER_RANK,
  MODELS,
  MODEL_BY_ID,
  PROVIDERS,
  QUALITY_LABELS,
  ROUTING_RULES,
  TASK_LABELS,
  TIER_LABELS,
  TIER_RANK,
  getModel,
  placementFor,
  placementsFor,
  PRICE_CHECKED_ON,
  type ModelInfo,
  type ProviderId,
  type QualityRequirement,
  type Rates,
  type TaskType,
  type Tier,
} from "./catalog";
import type { WorkloadLine } from "./workload";

const EPSILON = 1e-9;

export interface ModelEvaluation {
  /** Monthly cost at standard list prices, no levers. */
  stdMonthly: number;
  /** Monthly cost after caching is applied (before batch and routing). */
  afterCacheMonthly: number;
  /** Monthly cost after caching and batch (before routing). */
  finalMonthly: number;
  cacheSaving: number;
  batchSaving: number;
  cacheApplied: boolean;
  batchApplied: boolean;
  longContextApplied: boolean;
}

export interface LineLeverSavings {
  downgrade: number;
  caching: number;
  batch: number;
  routing: number;
  total: number;
}

export interface LineOption {
  modelId: string;
  name: string;
  providerId: ProviderId;
  tier: Tier;
  monthlyCost: number;
  savingsVsCurrent: number;
  isCurrent: boolean;
  tradeoff: string;
  evidence: string;
  sourceUrl: string;
  priceNote?: string;
}

export interface RoutingPlan {
  share: number;
  targetModelId: string;
  targetModelName: string;
  easyLabel: string;
  rationale: string;
  monthlySaving: number;
}

export interface LineResult {
  lineId: string;
  name: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  current: {
    modelId: string;
    name: string;
    providerId: ProviderId;
    monthlyCost: number;
  };
  recommended: {
    modelId: string;
    name: string;
    providerId: ProviderId;
    tier: Tier | null;
    monthlyCost: number;
  };
  downgraded: boolean;
  changeDescription: string;
  reason: string;
  savings: LineLeverSavings;
  routing: RoutingPlan | null;
  steps: { label: string; monthlyCost: number }[];
  topOptions: LineOption[];
  notes: string[];
}

export interface ReportTotals {
  currentMonthly: number;
  optimisedMonthly: number;
  committedDiscount: number;
  meterlineMonthly: number;
  selfServeMonthlySavings: number;
  monthlySavingsWithMeterline: number;
  annualSavings: number;
  annualSavingsWithMeterline: number;
  levers: { downgrade: number; caching: number; batch: number; routing: number };
}

export type LeadTier = "high" | "medium" | "low";

export interface ReportResult {
  generatedAt: string;
  priceCheckedOn: string;
  lines: LineResult[];
  totals: ReportTotals;
  tier: LeadTier;
  efficient: boolean;
  headline: string;
  message: string;
  leverOrder: { key: string; label: string; why: string }[];
  assumptions: { label: string; value: string }[];
}

// ---------------------------------------------------------------------------
// Rate selection and per-model evaluation
// ---------------------------------------------------------------------------

/** Pick standard or long-context rates for the average prompt size. */
export function ratesFor(model: ModelInfo, avgInputTokens: number): Rates {
  if (model.longContext && avgInputTokens > model.longContext.thresholdInputTokens) {
    return model.longContext.rates;
  }
  return model.rates;
}

/** Evaluate one model against one workload line. */
export function evaluateModel(model: ModelInfo, line: WorkloadLine): ModelEvaluation {
  const rates = ratesFor(model, line.avgInputTokens);
  const longContextApplied = rates !== model.rates;
  const R = line.requestsPerMonth;
  const I = line.avgInputTokens;
  const O = line.avgOutputTokens;
  const p = clamp01(line.cachePrefixShare);
  const b = clamp01(line.batchShare);

  const stdPerReq = (I * rates.input + O * rates.output) / 1e6;

  // Caching: the repeated prefix is billed at cache read price, except for the
  // small write share. A cache hit needs a published read price and enough tokens.
  const cachedTokens = p * I;
  const cacheApplied =
    rates.cacheRead !== null && cachedTokens > 0 && cachedTokens >= model.minCacheTokens;
  let cachePerReq = stdPerReq;
  if (cacheApplied) {
    const writePrice = rates.cacheWrite ?? 0;
    cachePerReq =
      ((I - cachedTokens) * rates.input +
        cachedTokens * (CACHE_WRITE_SHARE * writePrice + (1 - CACHE_WRITE_SHARE) * rates.cacheRead!) +
        O * rates.output) /
      1e6;
  }

  // Batch: batch share is billed at batch prices. At providers where batch does
  // not stack with caching (Groq), batch requests pay the batch rate on the
  // standard price and get no cache benefit.
  const batchFactor = rates.batchFactor;
  const batchApplies = batchFactor < 1 && b > 0;
  let afterCachePerReq: number;
  if (cacheApplied) {
    afterCachePerReq = (1 - b) * cachePerReq + b * (model.cacheStacksWithBatch ? cachePerReq : stdPerReq);
  } else {
    afterCachePerReq = stdPerReq;
  }
  const batchPerReq = model.cacheStacksWithBatch ? cachePerReq * batchFactor : stdPerReq * batchFactor;
  const finalPerReq = (1 - b) * (cacheApplied ? cachePerReq : stdPerReq) + b * batchPerReq;

  return {
    stdMonthly: R * stdPerReq,
    afterCacheMonthly: R * afterCachePerReq,
    finalMonthly: R * finalPerReq,
    cacheSaving: R * (stdPerReq - afterCachePerReq),
    batchSaving: R * (afterCachePerReq - finalPerReq),
    cacheApplied,
    batchApplied: batchApplies,
    longContextApplied,
  };
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.min(1, Math.max(0, v));
}

// ---------------------------------------------------------------------------
// Line optimisation
// ---------------------------------------------------------------------------

function tradeoffFor(tier: Tier, model: ModelInfo): string {
  const base =
    tier === "frontier"
      ? "Top quality, highest price. Pick it when a wrong answer is expensive."
      : tier === "mid"
        ? "Balanced quality and price. The usual production choice."
        : "Lowest price. Test a sample of your real inputs before switching.";
  return model.priceNote ? `${base} ${model.priceNote}` : base;
}

function chooseTarget(
  line: WorkloadLine,
  eligible: ReturnType<typeof placementsFor>,
): { model: ModelInfo; evaluation: ModelEvaluation; tier: Tier; downgraded: boolean } {
  const currentModel = getModel(line.modelId)!;
  const currentEval = evaluateModel(currentModel, line);

  let best: { model: ModelInfo; evaluation: ModelEvaluation; tier: Tier } | null = null;
  for (const p of eligible) {
    const m = getModel(p.modelId)!;
    const ev = evaluateModel(m, line);
    if (
      !best ||
      ev.stdMonthly < best.evaluation.stdMonthly - EPSILON ||
      (Math.abs(ev.stdMonthly - best.evaluation.stdMonthly) <= EPSILON &&
        TIER_RANK[p.tier] < TIER_RANK[best.tier])
    ) {
      best = { model: m, evaluation: ev, tier: p.tier };
    }
  }

  if (best && best.evaluation.stdMonthly < currentEval.stdMonthly - EPSILON) {
    return { ...best, downgraded: true };
  }
  const ownPlacement = placementFor(line.taskType, currentModel.id);
  const ownEval = evaluateModel(currentModel, line);
  const ownTier =
    ownPlacement?.tier ??
    (["frontier", "mid", "budget"] as Tier[]).find((t) => eligible.some((p) => p.tier === t)) ??
    "mid";
  return { model: currentModel, evaluation: ownEval, tier: ownTier, downgraded: false };
}

export function optimiseLine(line: WorkloadLine): LineResult {
  const notes: string[] = [];
  const currentModel = getModel(line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown model: ${line.modelId}`);
  }

  const minRank = MIN_TIER_RANK[line.qualityRequirement];
  const allPlacements = placementsFor(line.taskType);
  const eligible = allPlacements.filter((p) => TIER_RANK[p.tier] >= minRank);

  const currentEval = evaluateModel(currentModel, line);
  const target = chooseTarget(line, eligible);
  const recModel = target.model;
  const recEval = target.evaluation;

  const downgrade = target.downgraded ? currentEval.stdMonthly - recEval.stdMonthly : 0;
  const caching = recEval.cacheSaving;
  const batch = recEval.batchSaving;
  const afterLeverMonthly = recEval.afterCacheMonthly - batch;

  // Routing: only when the user accepts a mid-tier model ("good enough is fine"),
  // the recommended model is mid-tier, and a budget-tier model is cheaper.
  let routing: RoutingPlan | null = null;
  let routingSaving = 0;
  if (line.qualityRequirement === "good_enough" && target.downgraded && target.tier === "mid") {
    const budgetPlacements = allPlacements.filter((p) => p.tier === "budget");
    let bestSmall: { model: ModelInfo; evaluation: ModelEvaluation } | null = null;
    for (const p of budgetPlacements) {
      const m = getModel(p.modelId)!;
      const ev = evaluateModel(m, line);
      if (!bestSmall || ev.finalMonthly < bestSmall.evaluation.finalMonthly - EPSILON) {
        bestSmall = { model: m, evaluation: ev };
      }
    }
    if (bestSmall && bestSmall.evaluation.finalMonthly < recEval.finalMonthly - EPSILON) {
      const rule = ROUTING_RULES[line.taskType];
      routingSaving = rule.share * (recEval.finalMonthly - bestSmall.evaluation.finalMonthly);
      routing = {
        share: rule.share,
        targetModelId: bestSmall.model.id,
        targetModelName: bestSmall.model.name,
        easyLabel: rule.easyLabel,
        rationale: rule.why,
        monthlySaving: routingSaving,
      };
    }
  }

  const savings: LineLeverSavings = {
    downgrade,
    caching,
    batch,
    routing: routingSaving,
    total: downgrade + caching + batch + routingSaving,
  };
  const optimisedMonthly = afterLeverMonthly - routingSaving;

  // ---- Notes (why a lever was or was not applied) ----
  const currentPlacement = placementFor(line.taskType, currentModel.id);
  if (!currentPlacement) {
    notes.push(`${currentModel.name} is not ranked for ${TASK_LABELS[line.taskType].toLowerCase()}, so no downgrade is suggested.`);
  } else if (TIER_RANK[currentPlacement.tier] < minRank) {
    notes.push(
      `${currentModel.name} sits below your "${QUALITY_LABELS[line.qualityRequirement]}" bar for this task type. No cheaper model clears the bar, so we keep it.`,
    );
  }
  if (currentEval.longContextApplied) {
    notes.push(
      `Long-context prices apply to ${currentModel.name} because the average prompt is over ${currentModel.longContext!.thresholdInputTokens.toLocaleString("en-US")} tokens.`,
    );
  }
  if (line.cachePrefixShare > 0 && !recEval.cacheApplied) {
    const rates = ratesFor(recModel, line.avgInputTokens);
    if (rates.cacheRead === null) {
      notes.push(`${recModel.name} has no published cached-input price, so caching is not counted.`);
    } else if (line.cachePrefixShare * line.avgInputTokens < recModel.minCacheTokens) {
      notes.push(
        `The repeated prefix is under ${recModel.minCacheTokens.toLocaleString("en-US")} tokens, below the minimum cacheable length for ${recModel.name}.`,
      );
    }
  }
  if (line.batchShare > 0 && !recEval.batchApplied) {
    notes.push(`${recModel.name} has no batch discount, so batch pricing is not counted.`);
  }
  if (recModel.priceNote && target.downgraded) {
    notes.push(recModel.priceNote);
  }
  if (recModel.longContext && recEval.longContextApplied) {
    notes.push(
      `Long-context prices apply to ${recModel.name} because the average prompt is over ${recModel.longContext.thresholdInputTokens.toLocaleString("en-US")} tokens.`,
    );
  }

  // ---- Top three options (eligible models ranked by cost with cache + batch) ----
  const topOptions: LineOption[] = eligible
    .map((p) => {
      const m = getModel(p.modelId)!;
      const ev = evaluateModel(m, line);
      return {
        modelId: m.id,
        name: m.name,
        providerId: m.providerId,
        tier: p.tier,
        monthlyCost: ev.finalMonthly,
        savingsVsCurrent: currentEval.stdMonthly - ev.finalMonthly,
        isCurrent: m.id === currentModel.id,
        tradeoff: tradeoffFor(p.tier, m),
        evidence: p.evidence,
        sourceUrl: p.sourceUrl,
        priceNote: m.priceNote,
      };
    })
    .sort((a, b) => a.monthlyCost - b.monthlyCost || TIER_RANK[a.tier] - TIER_RANK[b.tier])
    .slice(0, 3);

  // ---- Reason and change description ----
  const recTier = placementFor(line.taskType, recModel.id)?.tier ?? target.tier;
  const pctSaved = currentEval.stdMonthly > 0 ? Math.round((savings.total / currentEval.stdMonthly) * 100) : 0;
  const leverNames: string[] = [];
  if (caching > 0.005) leverNames.push("prompt caching");
  if (batch > 0.005) leverNames.push("batch pricing");
  if (routingSaving > 0.005) leverNames.push("routing");

  let reason: string;
  if (target.downgraded) {
    const routingClause =
      routing && routingSaving > 0.005
        ? `, with ${Math.round(routing.share * 100)}% of easy requests routed to ${routing.targetModelName}`
        : "";
    reason = `Switch to ${recModel.name}: it is the cheapest ${TIER_LABELS[recTier].toLowerCase()}-tier model that meets your "${QUALITY_LABELS[line.qualityRequirement]}" bar for ${TASK_LABELS[line.taskType].toLowerCase()}, cutting this line's cost by ${pctSaved}%${routingClause}.`;
  } else if (savings.total > 0.005) {
    reason = `Keep ${recModel.name}: it is already the cheapest option that meets your bar, and the savings come from ${joinWords(leverNames)}.`;
  } else {
    reason = `Keep ${recModel.name}: it is already the cheapest option that meets your bar, and no caching, batch or routing lever applies to this line.`;
  }

  const changeDescription = target.downgraded
    ? `${currentModel.name} → ${recModel.name}${routing ? ` + ${Math.round(routing.share * 100)}% routed to ${routing.targetModelName}` : ""}`
    : routing
      ? `Keep ${recModel.name} + route ${Math.round(routing.share * 100)}% to ${routing.targetModelName}`
      : `Keep ${recModel.name}`;

  const steps = [
    { label: "Today (list prices)", monthlyCost: currentEval.stdMonthly },
    { label: `After downgrade → ${recModel.name}`, monthlyCost: recEval.stdMonthly },
    { label: "After prompt caching", monthlyCost: recEval.afterCacheMonthly },
    { label: "After batch pricing", monthlyCost: afterLeverMonthly },
    { label: routing ? `After routing ${Math.round(routing.share * 100)}% to ${routing.targetModelName}` : "Routing (not applied)", monthlyCost: optimisedMonthly },
  ];

  return {
    lineId: line.id,
    name: line.name,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    current: {
      modelId: currentModel.id,
      name: currentModel.name,
      providerId: currentModel.providerId,
      monthlyCost: currentEval.stdMonthly,
    },
    recommended: {
      modelId: recModel.id,
      name: recModel.name,
      providerId: recModel.providerId,
      tier: recTier,
      monthlyCost: optimisedMonthly,
    },
    downgraded: target.downgraded,
    changeDescription,
    reason,
    savings,
    routing,
    steps,
    topOptions,
    notes,
  };
}

function joinWords(words: string[]): string {
  if (words.length === 0) return "";
  if (words.length === 1) return words[0];
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

// ---------------------------------------------------------------------------
// Workload report
// ---------------------------------------------------------------------------

export function optimiseWorkload(lines: WorkloadLine[], now: Date = new Date()): ReportResult {
  if (lines.length === 0) throw new Error("At least one workload line is required.");
  const results = lines.map(optimiseLine);

  const sum = (pick: (r: LineResult) => number) => results.reduce((acc, r) => acc + pick(r), 0);
  const currentMonthly = sum((r) => r.current.monthlyCost);
  const levers = {
    downgrade: sum((r) => r.savings.downgrade),
    caching: sum((r) => r.savings.caching),
    batch: sum((r) => r.savings.batch),
    routing: sum((r) => r.savings.routing),
  };
  const selfServeMonthlySavings = sum((r) => r.savings.total);
  const optimisedMonthly = currentMonthly - selfServeMonthlySavings;
  const committedDiscount = optimisedMonthly * COMMITTED_DISCOUNT;
  const meterlineMonthly = optimisedMonthly - committedDiscount;
  const monthlySavingsWithMeterline = currentMonthly - meterlineMonthly;

  const totals: ReportTotals = {
    currentMonthly,
    optimisedMonthly,
    committedDiscount,
    meterlineMonthly,
    selfServeMonthlySavings,
    monthlySavingsWithMeterline,
    annualSavings: selfServeMonthlySavings * 12,
    annualSavingsWithMeterline: monthlySavingsWithMeterline * 12,
    levers,
  };

  const efficient = selfServeMonthlySavings < 0.5;
  const tier: LeadTier =
    monthlySavingsWithMeterline >= 1000 ? "high" : selfServeMonthlySavings < 50 ? "low" : "medium";

  let headline: string;
  let message: string;
  if (tier === "high") {
    headline = `Cut about ${usd(Math.round(monthlySavingsWithMeterline))} a month on LLM APIs`;
    message = `Model changes, caching, batch pricing and routing save ${usd(Math.round(selfServeMonthlySavings))} a month. Meterline committed capacity takes a flat 20% off list price on the optimised spend, taking the total to ${usd(Math.round(monthlySavingsWithMeterline))} a month.`;
  } else if (tier === "medium") {
    headline = `Save about ${usd(Math.round(monthlySavingsWithMeterline))} a month on LLM APIs`;
    message = `Model changes, caching, batch pricing and routing save ${usd(Math.round(selfServeMonthlySavings))} a month. Meterline committed capacity adds a flat 20% off list price on the optimised spend.`;
  } else if (efficient) {
    headline = "Your setup is already close to the cheapest it can be";
    message =
      "Our levers find almost no savings on list prices, and we did not invent any. Keep this report as a baseline. Tell us your stack and we will email you when prices change or drop.";
  } else {
    headline = `Only about ${usd(Math.round(selfServeMonthlySavings))} a month to save here`;
    message =
      "That is under $50 a month, so this workload is already fairly efficient. We did not invent extra savings. Tell us your stack and we will email you when prices drop for it.";
  }

  return {
    generatedAt: now.toISOString(),
    priceCheckedOn: PRICE_CHECKED_ON,
    lines: results,
    totals,
    tier,
    efficient,
    headline,
    message,
    leverOrder: [
      { key: "downgrade", label: "1. Model downgrade", why: "Pick the cheapest model that meets your quality bar. Every later lever uses the new model's prices." },
      { key: "caching", label: "2. Prompt caching", why: "Apply the selected model's cache read and write prices to the repeated prefix. Caching is measured on the replacement model, not the one you leave." },
      { key: "batch", label: "3. Batch pricing", why: "Discount only the share of requests that can wait, on the post-cache cost. Batch savings therefore exclude tokens already made cheap by caching." },
      { key: "routing", label: "4. Smart routing", why: "Send only the easy share of what is left to a small model. The other share keeps the post-lever price, so the two shares never overlap." },
      { key: "committed", label: "5. Meterline committed capacity", why: "A flat 20% off list price on the optimised spend, applied last so it never stacks on savings you already captured." },
    ],
    assumptions: [
      { label: "Cache writes", value: `${Math.round(CACHE_WRITE_SHARE * 100)}% of cached-prefix tokens pay the cache-write price each request (one write per ten requests in a warm cache window); the rest pay the cache-read price.` },
      { label: "Batch window", value: "Batch prices apply only to the share of requests you mark as able to wait up to 24 hours. DeepSeek has no batch discount." },
      { label: "Routing split", value: "Routing applies only when your requirement is \"good enough is fine\" and the recommended model is mid-tier. The easy share per task type is listed under each line." },
      { label: "Committed capacity", value: "Meterline committed capacity is a flat 20% off list price on optimised spend. No commitment size or term is assumed." },
      { label: "Prices", value: `Published list prices in USD per 1M tokens, checked ${PRICE_CHECKED_ON}. Peak prices are used where a provider has time-of-day pricing.` },
    ],
  };
}

function usd(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

export { MODELS, MODEL_BY_ID, PROVIDERS };
