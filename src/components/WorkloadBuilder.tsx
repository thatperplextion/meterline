"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  MODELS,
  PROVIDERS,
  PROVIDER_IDS,
  QUALITY_LABELS,
  QUALITY_REQUIREMENTS,
  TASK_LABELS,
  TASK_TYPES,
  modelsByProvider,
  type QualityRequirement,
  type TaskType,
} from "@/lib/catalog";
import { LIMITS, newLine, type LineField, type WorkloadLine } from "@/lib/workload";

const STORAGE_KEY = "meterline.draft.v1";

type DraftLine = WorkloadLine & { inferred: Partial<Record<LineField, boolean>> };

interface Draft {
  version: 1;
  intakeText: string;
  lines: DraftLine[];
  extraction: { summary: string; at: string } | null;
}

function defaultDraft(): Draft {
  return {
    version: 1,
    intakeText: "",
    extraction: null,
    lines: [
      {
        ...newLine({
          id: "line-1",
          name: "Support chatbot",
          providerId: "openai",
          modelId: "gpt-6.2-sol",
          requestsPerMonth: 40000,
          avgInputTokens: 2500,
          avgOutputTokens: 350,
          taskType: "chat",
          qualityRequirement: "good_enough",
          cachePrefixShare: 0.4,
          batchShare: 0,
        }),
        inferred: {},
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Draft store: React state backed by localStorage (survives page reloads).
// useSyncExternalStore keeps hydration safe and avoids setState in effects.
// ---------------------------------------------------------------------------

const listeners = new Set<() => void>();
let currentDraft: Draft = defaultDraft();
let hasLoadedFromStorage = false;
const SERVER_SNAPSHOT: Draft = defaultDraft();

function loadDraftFromStorage(): Draft {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return currentDraft;
    const parsed = JSON.parse(raw) as Partial<Draft>;
    if (parsed && Array.isArray(parsed.lines) && parsed.lines.length > 0) {
      return {
        version: 1,
        intakeText: typeof parsed.intakeText === "string" ? parsed.intakeText : "",
        extraction: parsed.extraction ?? null,
        lines: parsed.lines.map((l) => ({ ...newLine(l), ...l, inferred: l.inferred ?? {} })),
      };
    }
  } catch {
    // Ignore broken local state and start from the default draft.
  }
  return currentDraft;
}

function subscribeDraft(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function getDraftSnapshot(): Draft {
  if (!hasLoadedFromStorage && typeof window !== "undefined") {
    hasLoadedFromStorage = true;
    currentDraft = loadDraftFromStorage();
  }
  return currentDraft;
}

function getServerSnapshot(): Draft {
  return SERVER_SNAPSHOT;
}

function updateDraft(updater: (d: Draft) => Draft): void {
  currentDraft = updater(currentDraft);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(currentDraft));
  } catch {
    // Storage may be full or blocked; the form still works in memory.
  }
  for (const listener of listeners) listener();
}

interface ExtractedApiLine extends WorkloadLine {
  inferredFields: LineField[];
  note?: string;
}

interface IntakeError {
  message: string;
  errors?: string[];
}

function FieldLabel({ htmlFor, children, inferred }: { htmlFor?: string; children: React.ReactNode; inferred?: boolean }) {
  return (
    <label className="label" htmlFor={htmlFor}>
      <span>{children}</span>
      {inferred ? (
        <span className="pill border-ochre/40 bg-ochre/10 text-[9.5px] text-ochre normal-case">Inferred</span>
      ) : null}
    </label>
  );
}

function numberFrom(value: string, fallback: number): number {
  const n = Number(value.replace(/[,_\s]/g, ""));
  return Number.isFinite(n) ? n : fallback;
}

export default function WorkloadBuilder() {
  const router = useRouter();
  const draft = useSyncExternalStore(subscribeDraft, getDraftSnapshot, getServerSnapshot);
  const [extracting, setExtracting] = useState(false);
  const [intakeError, setIntakeError] = useState<IntakeError | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [calcErrors, setCalcErrors] = useState<string[]>([]);
  const reviewRef = useRef<HTMLDivElement>(null);

  function updateLine(id: string, patch: Partial<WorkloadLine>, field?: LineField) {
    updateDraft((d) => ({
      ...d,
      lines: d.lines.map((l) =>
        l.id === id ? { ...l, ...patch, inferred: field ? { ...l.inferred, [field]: false } : l.inferred } : l,
      ),
    }));
  }

  function addLine() {
    if (draft.lines.length >= LIMITS.maxLines) return;
    updateDraft((d) => ({
      ...d,
      lines: [...d.lines, { ...newLine({ id: `line-${Date.now().toString(36)}`, name: `Workload ${d.lines.length + 1}` }), inferred: {} }],
    }));
  }

  function removeLine(id: string) {
    updateDraft((d) => ({ ...d, lines: d.lines.length > 1 ? d.lines.filter((l) => l.id !== id) : d.lines }));
  }

  function setProvider(id: string, providerId: string) {
    const first = modelsByProvider(providerId as typeof PROVIDER_IDS[number])[0];
    updateLine(id, { providerId, modelId: first ? first.id : "" }, "modelId");
  }

  async function runExtraction() {
    const text = draft.intakeText.trim();
    if (text.length < 10) {
      setIntakeError({ message: "Describe your workload in at least 10 characters, or fill in the form below." });
      return;
    }
    if (text.length > 2000) {
      setIntakeError({ message: "Keep the description under 2,000 characters, or fill in the form below." });
      return;
    }
    setExtracting(true);
    setIntakeError(null);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok: true; lines: ExtractedApiLine[]; summary: string }
        | { ok: false; message?: string; errors?: string[] }
        | null;
      if (!res.ok || !data || !data.ok) {
        setIntakeError({
          message:
            (data && !data.ok && data.message) ||
            "AI intake is not available right now. Fill in the workload manually below.",
          errors: data && !data.ok ? data.errors : undefined,
        });
        return;
      }
      const stamp = Date.now().toString(36);
      const lines: DraftLine[] = data.lines.map((l, i) => {
        const inferred: Partial<Record<LineField, boolean>> = {};
        for (const f of l.inferredFields ?? []) inferred[f] = true;
        return {
          id: `${stamp}-${i}`,
          name: l.name,
          providerId: l.providerId,
          modelId: l.modelId,
          requestsPerMonth: l.requestsPerMonth,
          avgInputTokens: l.avgInputTokens,
          avgOutputTokens: l.avgOutputTokens,
          taskType: l.taskType,
          qualityRequirement: l.qualityRequirement,
          cachePrefixShare: l.cachePrefixShare,
          batchShare: l.batchShare,
          inferred,
        };
      });
      updateDraft((d) => ({
        ...d,
        lines,
        extraction: { summary: data.summary || `Extracted ${lines.length} workload ${lines.length === 1 ? "line" : "lines"}.`, at: new Date().toLocaleTimeString() },
      }));
      // Bring the review area into view after the lines render.
      window.setTimeout(() => reviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    } catch {
      setIntakeError({
        message: "Could not reach the AI intake service. Check your connection, or fill in the workload manually below.",
      });
    } finally {
      setExtracting(false);
    }
  }

  async function calculate() {
    // The server clamps out-of-range numbers, so an empty field (parsed as 0) must be caught here.
    const missing = draft.lines
      .map((l, i) => {
        const empty = [
          l.requestsPerMonth < LIMITS.minRequestsPerMonth && "requests / month",
          l.avgInputTokens < LIMITS.minTokens && "input tokens",
          l.avgOutputTokens < LIMITS.minTokens && "output tokens",
        ].filter(Boolean);
        return empty.length ? `Line ${i + 1} (${l.name || "untitled"}): enter ${empty.join(", ")}.` : null;
      })
      .filter((e): e is string => e !== null);
    if (missing.length) {
      setCalcErrors(missing);
      return;
    }
    setCalcErrors([]);
    setCalculating(true);
    try {
      const lines: WorkloadLine[] = draft.lines.map((l) => ({
        id: l.id,
        name: l.name,
        providerId: l.providerId,
        modelId: l.modelId,
        requestsPerMonth: l.requestsPerMonth,
        avgInputTokens: l.avgInputTokens,
        avgOutputTokens: l.avgOutputTokens,
        taskType: l.taskType,
        qualityRequirement: l.qualityRequirement,
        cachePrefixShare: l.cachePrefixShare,
        batchShare: l.batchShare,
      }));
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok: true; url: string }
        | { ok: false; message?: string; errors?: string[] }
        | null;
      if (!res.ok || !data || !data.ok) {
        const errs = data && !data.ok ? (data.errors ?? [data.message ?? "Could not calculate the report. Try again."]) : ["Could not calculate the report. Try again."];
        setCalcErrors(errs);
        return;
      }
      router.push(data.url);
    } catch {
      setCalcErrors(["Could not reach the server. Check your connection and try again."]);
    } finally {
      setCalculating(false);
    }
  }

  const providerModels = (providerId: string) =>
    modelsByProvider(providerId as typeof PROVIDER_IDS[number]).length > 0
      ? modelsByProvider(providerId as typeof PROVIDER_IDS[number])
      : MODELS;

  const inferredCount = draft.lines.reduce((n, l) => n + Object.values(l.inferred).filter(Boolean).length, 0);

  return (
    <section id="builder-panel" className="card overflow-hidden p-0" aria-labelledby="builder-title">
      <h2 id="builder-title" className="sr-only">
        Describe your workload
      </h2>

      {/* ---------- 01 Plain-English intake ---------- */}
      <div className="on-dark border-b border-ink/20 bg-ink p-5 text-bone sm:p-7 lg:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow-light">Step 01 / Plain English</p>
            <h3 className="mt-2.5 font-serif text-xl font-semibold text-bone sm:text-2xl">
              Describe it. We will line it up.
            </h3>
          </div>
          <span className="pill border-signal-2/50 text-signal-2">Optional AI step</span>
        </div>
        <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-bone/60">
          Write what you run and how much. We turn it into editable workload lines. Nothing is priced until you
          review the fields and press <span className="font-semibold text-bone">Calculate</span>.
        </p>
        <label className="sr-only" htmlFor="intake-text">
          Describe your LLM workload
        </label>
        <textarea
          id="intake-text"
          className="field-dark mt-4 min-h-28 resize-y"
          maxLength={2000}
          placeholder={'e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'}
          value={draft.intakeText}
          onChange={(e) => updateDraft((d) => ({ ...d, intakeText: e.target.value }))}
        />
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="button" className="btn-primary" onClick={runExtraction} disabled={extracting}>
            {extracting ? "Reading your description…" : "Extract workload lines"}
            {!extracting ? <span aria-hidden="true">→</span> : null}
          </button>
          <span className="max-w-md text-xs leading-relaxed text-bone/50">
            Uses one small LLM call. If it is off, busy or returns bad data, the manual form below still works.
          </span>
        </div>
        {intakeError ? (
          <div
            role="alert"
            className="mt-4 rounded-[2px] border border-signal-2/50 border-l-[3px] border-l-signal-2 bg-ink-2 p-4 text-sm text-bone"
          >
            <p className="font-semibold">AI intake is not available. Use the manual form below.</p>
            <p className="mt-1 text-bone/65">{intakeError.message}</p>
            {intakeError.errors?.length ? (
              <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-bone/55">
                {intakeError.errors.slice(0, 4).map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* ---------- 02 Review + manual form ---------- */}
      <div ref={reviewRef} className="scroll-mt-4 p-5 sm:p-7 lg:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Step 02 / Review</p>
            <h3 className="mt-2.5 font-serif text-xl font-semibold text-ink sm:text-2xl">
              Check each line before it is priced.
            </h3>
            <p className="mt-1.5 text-sm text-quiet">
              {draft.lines.length} {draft.lines.length === 1 ? "line" : "lines"}
              {inferredCount > 0 ? (
                <>
                  {" · "}
                  <span className="font-semibold text-ochre">
                    {inferredCount} {inferredCount === 1 ? "value was" : "values were"} inferred
                  </span>{" "}
                  (marked below). Change anything that is off.
                </>
              ) : (
                " · no inferred values"
              )}
            </p>
          </div>
          <button type="button" className="btn-ghost" onClick={addLine} disabled={draft.lines.length >= LIMITS.maxLines}>
            + Add line
          </button>
        </div>

        {draft.extraction ? (
          <div className="mt-4 border-l-[3px] border-signal bg-paper-2/70 px-4 py-3 text-sm text-ink">
            <span className="font-semibold">AI extraction ready to review.</span>{" "}
            {draft.extraction.summary}{" "}
            <span className="text-quiet">
              Fields marked “Inferred” were guessed or defaulted by the model. Edit any value to clear the mark. Cost
              is calculated only when you press Calculate.
            </span>
          </div>
        ) : null}

        <div className="mt-5 space-y-4">
          {draft.lines.map((line, index) => {
            const isInferred = (f: LineField) => Boolean(line.inferred[f]);
            const modelInfo = MODELS.find((m) => m.id === line.modelId);
            return (
              <fieldset key={line.id} className="rounded-[2px] border border-ink/15 bg-paper/60 p-4 sm:p-5">
                <legend className="sr-only">Workload line {index + 1}</legend>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 pb-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-mono text-[10.5px] font-semibold tracking-[0.16em] text-signal-deep uppercase">
                      Line {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="hidden truncate font-serif text-base font-semibold text-ink sm:inline">
                      {line.name || "Untitled line"}
                    </span>
                  </div>
                  {draft.lines.length > 1 ? (
                    <button
                      type="button"
                      className="font-mono text-[10px] font-medium tracking-[0.1em] text-quiet uppercase underline-offset-4 transition hover:text-signal-deep hover:underline"
                      onClick={() => removeLine(line.id)}
                      aria-label={`Remove ${line.name || `line ${index + 1}`}`}
                    >
                      Remove line
                    </button>
                  ) : null}
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="lg:col-span-2">
                    <FieldLabel htmlFor={`${line.id}-name`} inferred={isInferred("name")}>
                      Line name
                    </FieldLabel>
                    <input
                      id={`${line.id}-name`}
                      className="field"
                      maxLength={LIMITS.maxNameChars}
                      value={line.name}
                      onChange={(e) => updateLine(line.id, { name: e.target.value }, "name")}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor={`${line.id}-task`} inferred={isInferred("taskType")}>
                      Task type
                    </FieldLabel>
                    <select
                      id={`${line.id}-task`}
                      className="field"
                      value={line.taskType}
                      onChange={(e) => updateLine(line.id, { taskType: e.target.value as TaskType }, "taskType")}
                    >
                      {TASK_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {TASK_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor={`${line.id}-quality`} inferred={isInferred("qualityRequirement")}>
                      Quality requirement
                    </FieldLabel>
                    <select
                      id={`${line.id}-quality`}
                      className="field"
                      value={line.qualityRequirement}
                      onChange={(e) =>
                        updateLine(line.id, { qualityRequirement: e.target.value as QualityRequirement }, "qualityRequirement")
                      }
                    >
                      {QUALITY_REQUIREMENTS.map((q) => (
                        <option key={q} value={q}>
                          {QUALITY_LABELS[q]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <FieldLabel htmlFor={`${line.id}-provider`} inferred={isInferred("modelId")}>
                      Current provider
                    </FieldLabel>
                    <select
                      id={`${line.id}-provider`}
                      className="field"
                      value={line.providerId}
                      onChange={(e) => setProvider(line.id, e.target.value)}
                    >
                      {PROVIDER_IDS.map((p) => (
                        <option key={p} value={p}>
                          {PROVIDERS[p].name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor={`${line.id}-model`} inferred={isInferred("modelId")}>
                      Current model
                    </FieldLabel>
                    <select
                      id={`${line.id}-model`}
                      className="field"
                      value={line.modelId}
                      onChange={(e) => updateLine(line.id, { modelId: e.target.value }, "modelId")}
                    >
                      {providerModels(line.providerId).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} · ${m.rates.input}/${m.rates.output}
                        </option>
                      ))}
                    </select>
                    {modelInfo?.priceNote ? (
                      <p className="mt-1 text-[11px] leading-snug text-ochre">{modelInfo.priceNote}</p>
                    ) : (
                      <p className="mt-1 font-mono text-[10px] tracking-[0.04em] text-quiet">
                        USD per 1M input / output tokens
                      </p>
                    )}
                  </div>
                  <div>
                    <FieldLabel htmlFor={`${line.id}-req`} inferred={isInferred("requestsPerMonth")}>
                      Requests per month
                    </FieldLabel>
                    <input
                      id={`${line.id}-req`}
                      className="field tabular-nums"
                      inputMode="numeric"
                      type="number"
                      min={LIMITS.minRequestsPerMonth}
                      max={LIMITS.maxRequestsPerMonth}
                      value={Number.isFinite(line.requestsPerMonth) ? line.requestsPerMonth : ""}
                      onChange={(e) =>
                        updateLine(line.id, { requestsPerMonth: numberFrom(e.target.value, 0) }, "requestsPerMonth")
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <FieldLabel htmlFor={`${line.id}-in`} inferred={isInferred("avgInputTokens")}>
                        Avg input tokens
                      </FieldLabel>
                      <input
                        id={`${line.id}-in`}
                        className="field tabular-nums"
                        type="number"
                        inputMode="numeric"
                        min={LIMITS.minTokens}
                        max={LIMITS.maxTokens}
                        value={Number.isFinite(line.avgInputTokens) ? line.avgInputTokens : ""}
                        onChange={(e) => updateLine(line.id, { avgInputTokens: numberFrom(e.target.value, 0) }, "avgInputTokens")}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor={`${line.id}-out`} inferred={isInferred("avgOutputTokens")}>
                        Avg output tokens
                      </FieldLabel>
                      <input
                        id={`${line.id}-out`}
                        className="field tabular-nums"
                        type="number"
                        inputMode="numeric"
                        min={LIMITS.minTokens}
                        max={LIMITS.maxTokens}
                        value={Number.isFinite(line.avgOutputTokens) ? line.avgOutputTokens : ""}
                        onChange={(e) => updateLine(line.id, { avgOutputTokens: numberFrom(e.target.value, 0) }, "avgOutputTokens")}
                      />
                    </div>
                  </div>

                  <div>
                    <FieldLabel htmlFor={`${line.id}-cache`} inferred={isInferred("cachePrefixShare")}>
                      Repeated prefix for caching:{" "}
                      <span className="ml-1 font-semibold text-signal-deep tabular-nums normal-case">
                        {Math.round(line.cachePrefixShare * 100)}%
                      </span>
                    </FieldLabel>
                    <input
                      id={`${line.id}-cache`}
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      className="w-full"
                      value={Math.round(line.cachePrefixShare * 100)}
                      aria-valuetext={`${Math.round(line.cachePrefixShare * 100)} percent of input is a repeated prefix`}
                      onChange={(e) => updateLine(line.id, { cachePrefixShare: Number(e.target.value) / 100 }, "cachePrefixShare")}
                    />
                    <p className="mt-1 text-[11px] leading-snug text-quiet">
                      Share of input tokens that repeats between requests (system prompt, shared context).
                    </p>
                  </div>
                  <div>
                    <FieldLabel htmlFor={`${line.id}-batch`} inferred={isInferred("batchShare")}>
                      Requests that can wait 24h:{" "}
                      <span className="ml-1 font-semibold text-signal-deep tabular-nums normal-case">
                        {Math.round(line.batchShare * 100)}%
                      </span>
                    </FieldLabel>
                    <input
                      id={`${line.id}-batch`}
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      className="w-full"
                      value={Math.round(line.batchShare * 100)}
                      aria-valuetext={`${Math.round(line.batchShare * 100)} percent of requests can wait up to 24 hours`}
                      onChange={(e) => updateLine(line.id, { batchShare: Number(e.target.value) / 100 }, "batchShare")}
                    />
                    <p className="mt-1 text-[11px] leading-snug text-quiet">
                      Share of requests that can use the provider’s slower, cheaper batch API.
                    </p>
                  </div>
                </div>
              </fieldset>
            );
          })}
        </div>

        {calcErrors.length > 0 ? (
          <div
            role="alert"
            className="mt-5 rounded-[2px] border border-signal-deep/40 border-l-[3px] border-l-signal-deep bg-signal/10 p-4 text-sm text-ink"
          >
            <ul className="list-disc space-y-0.5 pl-5">
              {calcErrors.slice(0, 5).map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-ink/10 pt-6">
          <button type="button" className="btn-primary px-7 py-3.5 text-base" onClick={calculate} disabled={calculating}>
            {calculating ? "Calculating…" : "Calculate my savings"}
            {!calculating ? <span aria-hidden="true">→</span> : null}
          </button>
          <p className="max-w-xs text-xs leading-relaxed text-quiet">
            Free, no sign-up to see results. Your form is saved in this browser only.
          </p>
        </div>
      </div>
    </section>
  );
}
