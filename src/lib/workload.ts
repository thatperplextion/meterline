import {
  MODEL_BY_ID,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type QualityRequirement,
  type TaskType,
} from "./catalog";

export const LINE_FIELDS = [
  "name",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "cachePrefixShare",
  "batchShare",
] as const;

export type LineField = (typeof LINE_FIELDS)[number];

export interface WorkloadLine {
  id: string;
  name: string;
  providerId: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Share (0..1) of input tokens that is a repeated prefix. */
  cachePrefixShare: number;
  /** Share (0..1) of requests that can wait up to 24 hours. */
  batchShare: number;
}

export interface Workload {
  lines: WorkloadLine[];
}

export const LIMITS = {
  maxLines: 8,
  maxNameChars: 80,
  maxRequestsPerMonth: 500_000_000,
  maxTokens: 2_000_000,
  minRequestsPerMonth: 1,
  minTokens: 1,
} as const;

export function newLine(partial: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: partial.id ?? `line-${Math.random().toString(36).slice(2, 10)}`,
    name: "New workload",
    providerId: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 100_000,
    avgInputTokens: 1_500,
    avgOutputTokens: 400,
    taskType: "chat",
    qualityRequirement: "good_enough",
    cachePrefixShare: 0,
    batchShare: 0,
    ...partial,
  };
}

/**
 * Validate and normalise a workload payload from an API request.
 * Returns cleaned lines or a list of human-readable errors.
 */
export function validateWorkloadLines(raw: unknown): { ok: true; lines: WorkloadLine[] } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (!raw || typeof raw !== "object" || !Array.isArray((raw as { lines?: unknown }).lines)) {
    return { ok: false, errors: ["Body must be { lines: [...] }."] };
  }
  const input = (raw as { lines: unknown[] }).lines;
  if (input.length < 1) errors.push("Add at least one workload line.");
  if (input.length > LIMITS.maxLines) errors.push(`At most ${LIMITS.maxLines} workload lines are supported.`);

  const lines: WorkloadLine[] = [];
  input.slice(0, LIMITS.maxLines).forEach((item, i) => {
    const n = i + 1;
    if (!item || typeof item !== "object") {
      errors.push(`Line ${n}: not an object.`);
      return;
    }
    const o = item as Record<string, unknown>;
    const name = typeof o.name === "string" && o.name.trim() ? o.name.trim().slice(0, LIMITS.maxNameChars) : `Line ${n}`;
    const modelId = typeof o.modelId === "string" ? o.modelId : "";
    const num = (key: string, min: number, max: number): number | null => {
      const v = o[key];
      if (typeof v !== "number" || !Number.isFinite(v)) {
        errors.push(`Line ${n} (${name}): ${key} must be a number.`);
        return null;
      }
      return Math.min(max, Math.max(min, v));
    };
    const requestsPerMonth = num("requestsPerMonth", LIMITS.minRequestsPerMonth, LIMITS.maxRequestsPerMonth);
    const avgInputTokens = num("avgInputTokens", LIMITS.minTokens, LIMITS.maxTokens);
    const avgOutputTokens = num("avgOutputTokens", LIMITS.minTokens, LIMITS.maxTokens);
    const cacheShare = num("cachePrefixShare", 0, 1);
    const batchShare = num("batchShare", 0, 1);
    const taskType = o.taskType as TaskType;
    const qualityRequirement = o.qualityRequirement as QualityRequirement;
    if (typeof o.taskType !== "string" || !TASK_TYPES.includes(taskType)) {
      errors.push(`Line ${n} (${name}): taskType must be one of ${TASK_TYPES.join(", ")}.`);
    }
    if (typeof o.qualityRequirement !== "string" || !QUALITY_REQUIREMENTS.includes(qualityRequirement)) {
      errors.push(`Line ${n} (${name}): qualityRequirement must be one of ${QUALITY_REQUIREMENTS.join(", ")}.`);
    }
    const model = typeof o.modelId === "string" ? MODEL_BY_ID[o.modelId] : undefined;
    if (!model) {
      errors.push(`Line ${n} (${name}): modelId must be a model in the catalog.`);
    }
    if (requestsPerMonth === null || avgInputTokens === null || avgOutputTokens === null || cacheShare === null || batchShare === null) {
      return;
    }
    if (!model || !TASK_TYPES.includes(taskType) || !QUALITY_REQUIREMENTS.includes(qualityRequirement)) {
      return;
    }
    lines.push({
      id: typeof o.id === "string" && o.id ? o.id.slice(0, 40) : `line-${n}`,
      name,
      providerId: model.providerId,
      modelId,
      requestsPerMonth: Math.round(requestsPerMonth),
      avgInputTokens: Math.round(avgInputTokens),
      avgOutputTokens: Math.round(avgOutputTokens),
      taskType,
      qualityRequirement,
      cachePrefixShare: cacheShare,
      batchShare,
    });
  });

  return errors.length > 0 ? { ok: false, errors } : { ok: true, lines };
}
