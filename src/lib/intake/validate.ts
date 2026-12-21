import { z } from "zod";
import { QUALITY_REQUIREMENTS, TASK_TYPES, findModelLoose, type QualityRequirement, type TaskType } from "../catalog";
import { LIMITS, LINE_FIELDS, type LineField, type WorkloadLine } from "../workload";

export interface ExtractedLine extends WorkloadLine {
  inferredFields: LineField[];
  note: string;
}

export interface IntakeValidationOk {
  ok: true;
  lines: ExtractedLine[];
  summary: string;
}

export interface IntakeValidationFail {
  ok: false;
  errors: string[];
}

const taskEnum = z.enum(TASK_TYPES as [TaskType, ...TaskType[]]);
const qualityEnum = z.enum(QUALITY_REQUIREMENTS as [QualityRequirement, ...QualityRequirement[]]);
const fieldEnum = z.enum(LINE_FIELDS as unknown as [LineField, ...LineField[]]);

export const intakeLineSchema = z.object({
  name: z.string().max(200).optional(),
  providerId: z.string().max(40).optional(),
  modelId: z.string().min(1).max(80),
  requestsPerMonth: z.number().finite(),
  avgInputTokens: z.number().finite(),
  avgOutputTokens: z.number().finite(),
  taskType: taskEnum,
  qualityRequirement: qualityEnum,
  cachePrefixShare: z.number().finite(),
  batchShare: z.number().finite(),
  inferredFields: z.array(fieldEnum).max(LINE_FIELDS.length).optional(),
  note: z.string().max(400).optional(),
});

export const intakeOutputSchema = z.object({
  lines: z.array(intakeLineSchema).min(1).max(6),
  summary: z.string().max(400).optional(),
});

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/**
 * Validate raw LLM output (already JSON-parsed) against the schema and the
 * catalog. Unknown models, wrong types and missing fields are hard errors.
 * Out-of-range numbers are clamped to safe limits. Extra keys are dropped.
 */
export function validateIntakeOutput(raw: unknown): IntakeValidationOk | IntakeValidationFail {
  const parsed = intakeOutputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.slice(0, 6).map((issue) => {
        const path = issue.path.join(".");
        return path ? `${path}: ${issue.message}` : issue.message;
      }),
    };
  }

  const errors: string[] = [];
  const lines: ExtractedLine[] = [];
  parsed.data.lines.forEach((item, i) => {
    const model = findModelLoose(item.modelId);
    if (!model) {
      errors.push(`lines.${i}.modelId: "${item.modelId}" is not in the catalog.`);
      return;
    }
    if (item.providerId && item.providerId.toLowerCase() !== model.providerId) {
      errors.push(
        `lines.${i}.providerId: "${item.providerId}" does not match model ${model.id} (${model.providerId}).`,
      );
      return;
    }
    const name = (item.name ?? model.name).trim().slice(0, LIMITS.maxNameChars) || model.name;
    const inferred = new Set<LineField>(item.inferredFields ?? []);
    const requestsPerMonth = Math.round(
      clamp(item.requestsPerMonth, LIMITS.minRequestsPerMonth, LIMITS.maxRequestsPerMonth),
    );
    const avgInputTokens = Math.round(clamp(item.avgInputTokens, LIMITS.minTokens, LIMITS.maxTokens));
    const avgOutputTokens = Math.round(clamp(item.avgOutputTokens, LIMITS.minTokens, LIMITS.maxTokens));
    const cachePrefixShare = clamp(item.cachePrefixShare, 0, 1);
    const batchShare = clamp(item.batchShare, 0, 1);
    // Record fields that we had to clamp so the visitor sees them as adjusted.
    if (item.requestsPerMonth !== requestsPerMonth) inferred.add("requestsPerMonth");
    if (item.avgInputTokens !== avgInputTokens) inferred.add("avgInputTokens");
    if (item.avgOutputTokens !== avgOutputTokens) inferred.add("avgOutputTokens");
    if (item.cachePrefixShare !== cachePrefixShare) inferred.add("cachePrefixShare");
    if (item.batchShare !== batchShare) inferred.add("batchShare");

    lines.push({
      id: `line-${i + 1}`,
      name,
      providerId: model.providerId,
      modelId: model.id,
      requestsPerMonth,
      avgInputTokens,
      avgOutputTokens,
      taskType: item.taskType,
      qualityRequirement: item.qualityRequirement,
      cachePrefixShare,
      batchShare,
      inferredFields: [...inferred],
      note: (item.note ?? "").trim().slice(0, 240),
    });
  });

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, lines, summary: (parsed.data.summary ?? "").trim().slice(0, 240) };
}

/** Parse the text content returned by the LLM and validate it. */
export function parseIntakeContent(content: string): IntakeValidationOk | IntakeValidationFail {
  const cleaned = content
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  let raw: unknown;
  try {
    raw = JSON.parse(cleaned);
  } catch {
    return { ok: false, errors: ["LLM output was not valid JSON."] };
  }
  return validateIntakeOutput(raw);
}
