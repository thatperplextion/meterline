import Link from "next/link";
import type { StoredReport } from "@/lib/store";
import {
  PROVIDERS,
  PROVIDER_IDS,
  QUALITY_LABELS,
  TASK_LABELS,
  TIER_LABELS,
  type Tier,
} from "@/lib/catalog";
import type { LineResult, ReportResult } from "@/lib/engine";
import { formatPercent, formatUsd } from "@/lib/format";
import LeadForm from "./LeadForm";
import ShareButton from "./ShareButton";

const TIER_STYLES: Record<Tier, string> = {
  frontier: "border-violet-400/40 bg-violet-400/10 text-violet-200",
  mid: "border-mint-400/40 bg-mint-400/10 text-mint-100",
  budget: "border-sky-400/40 bg-sky-400/10 text-sky-200",
};

const LEVER_ROWS = [
  { key: "downgrade", label: "Downgrade", hint: "Model change", bar: "bg-mint-400" },
  { key: "caching", label: "Caching", hint: "Repeated prefix", bar: "bg-sky-400" },
  { key: "batch", label: "Batch", hint: "24h window", bar: "bg-violet-400" },
  { key: "routing", label: "Routing", hint: "Easy requests", bar: "bg-lime-400" },
] as const;

function LeverChart({ result }: { result: ReportResult }) {
  const { levers, currentMonthly, selfServeMonthlySavings } = result.totals;
  const max = Math.max(levers.downgrade, levers.caching, levers.batch, levers.routing, 0.000001);
  const summary = LEVER_ROWS.map((l) => `${l.label}: ${formatUsd(levers[l.key])}`).join(", ");

  return (
    <div>
      <div role="img" aria-label={`Monthly savings by lever. ${summary}.`} className="space-y-4">
        {LEVER_ROWS.map((l) => {
          const value = levers[l.key];
          const width = value > 0.005 ? Math.max(2, (value / max) * 100) : 0;
          const share = currentMonthly > 0 ? value / currentMonthly : 0;
          return (
            <div key={l.key} className="grid grid-cols-[92px_1fr_88px] items-center gap-3">
              <div>
                <div className="text-sm font-medium text-white">{l.label}</div>
                <div className="text-[11px] text-mist-400">{l.hint}</div>
              </div>
              <div className="h-7 overflow-hidden rounded-md bg-ink-800">
                {width > 0 ? (
                  <div
                    className={`flex h-full items-center rounded-md ${l.bar} px-2 text-[11px] font-semibold text-ink-950`}
                    style={{ width: `${width}%` }}
                  >
                    {width > 18 ? formatPercent(share, 0) : ""}
                  </div>
                ) : (
                  <div className="flex h-full items-center px-2 text-[11px] text-mist-400">No saving</div>
                )}
              </div>
              <div className="text-right text-sm font-semibold text-white tabular-nums">
                {value > 0.005 ? `−${formatUsd(value)}` : "$0"}
              </div>
            </div>
          );
        })}
        <div className="grid grid-cols-[92px_1fr_88px] items-center gap-3 border-t border-ink-700/70 pt-3">
          <div className="text-sm font-semibold text-mint-300">Total</div>
          <div className="text-xs text-mist-400">Self-serve levers, before Meterline committed capacity</div>
          <div className="text-right text-sm font-bold text-mint-300 tabular-nums">
            −{formatUsd(selfServeMonthlySavings)}
          </div>
        </div>
      </div>
    </div>
  );
}

function OptionTable({ line }: { line: LineResult }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[620px] border-collapse text-left text-sm">
        <caption className="sr-only">Top three model options for {line.name}</caption>
        <thead>
          <tr className="text-[11px] tracking-wider text-mist-400 uppercase">
            <th scope="col" className="py-2 pr-3 font-medium">
              Option
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Quality tier
            </th>
            <th scope="col" className="py-2 pr-3 text-right font-medium">
              Est. monthly
            </th>
            <th scope="col" className="py-2 pr-3 text-right font-medium">
              vs today
            </th>
            <th scope="col" className="py-2 font-medium">
              Trade-off
            </th>
          </tr>
        </thead>
        <tbody>
          {line.topOptions.map((opt) => (
            <tr key={opt.modelId} className="border-t border-ink-700/60 align-top">
              <td className="py-3 pr-3">
                <div className="font-medium text-white">
                  {opt.name}
                  {opt.isCurrent ? (
                    <span className="ml-2 rounded-full border border-ink-600 px-2 py-0.5 text-[10px] font-medium text-mist-300">
                      Current
                    </span>
                  ) : null}
                </div>
                <div className="text-[11px] text-mist-400">{PROVIDERS[opt.providerId]?.name}</div>
              </td>
              <td className="py-3 pr-3">
                <span className={`pill ${TIER_STYLES[opt.tier]}`}>{TIER_LABELS[opt.tier]}</span>
              </td>
              <td className="py-3 pr-3 text-right font-semibold text-white tabular-nums">{formatUsd(opt.monthlyCost)}</td>
              <td
                className={`py-3 pr-3 text-right tabular-nums ${
                  opt.savingsVsCurrent > 0.005 ? "text-mint-300" : opt.savingsVsCurrent < -0.005 ? "text-rose-300" : "text-mist-400"
                }`}
              >
                {opt.savingsVsCurrent > 0.005
                  ? `−${formatUsd(opt.savingsVsCurrent)}`
                  : opt.savingsVsCurrent < -0.005
                    ? `+${formatUsd(-opt.savingsVsCurrent)}`
                    : "—"}
              </td>
              <td className="max-w-[260px] py-3 text-xs leading-relaxed text-mist-300">
                {opt.tradeoff}
                <span className="mt-1 block text-[11px] text-mist-400">
                  {opt.evidence}{" "}
                  <a
                    href={opt.sourceUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-mint-300 underline underline-offset-2 hover:text-mint-200"
                  >
                    source ↗
                  </a>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LineCard({ line, index }: { line: LineResult; index: number }) {
  const raw = line.savings;
  const hasSavings = raw.total > 0.005;
  const todayPct = line.current.monthlyCost > 0 ? Math.round((raw.total / line.current.monthlyCost) * 100) : 0;

  return (
    <article className="card p-5 sm:p-6" aria-labelledby={`line-${index}-title`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill border-ink-600 bg-ink-800 text-mist-300">Line {index + 1}</span>
            <span className="pill border-ink-600 bg-ink-800 text-mist-300">{TASK_LABELS[line.taskType]}</span>
            <span className="pill border-ink-600 bg-ink-800 text-mist-300">{QUALITY_LABELS[line.qualityRequirement]}</span>
          </div>
          <h3 id={`line-${index}-title`} className="mt-2 text-xl font-semibold text-white">
            {line.name}
          </h3>
        </div>
        <div className="text-right">
          <div className="text-[11px] tracking-wider text-mist-400 uppercase">Saving</div>
          <div className={`text-2xl font-bold tabular-nums ${hasSavings ? "text-mint-300" : "text-mist-300"}`}>
            {hasSavings ? `${formatUsd(raw.total)}/mo` : "$0/mo"}
          </div>
          {hasSavings ? <div className="text-xs text-mist-400">{todayPct}% of this line</div> : null}
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-stretch">
        <div className="rounded-xl border border-ink-700 bg-ink-950/50 p-4">
          <div className="text-[11px] tracking-wider text-mist-400 uppercase">Today</div>
          <div className="mt-1 text-base font-semibold text-white">{line.current.name}</div>
          <div className="text-xs text-mist-400">{PROVIDERS[line.current.providerId]?.name}</div>
          <div className="mt-3 text-2xl font-bold text-white tabular-nums">{formatUsd(line.current.monthlyCost)}<span className="text-sm font-medium text-mist-400">/mo</span></div>
          <div className="text-[11px] text-mist-400">List prices, no levers</div>
        </div>
        <div className="flex items-center justify-center text-mint-400" aria-hidden="true">
          <span className="hidden text-2xl sm:inline">→</span>
          <span className="text-sm font-medium sm:hidden">becomes</span>
        </div>
        <div className={`rounded-xl border p-4 ${hasSavings ? "border-mint-400/40 bg-mint-400/[0.06]" : "border-ink-700 bg-ink-950/50"}`}>
          <div className="text-[11px] tracking-wider text-mint-300 uppercase">Recommended</div>
          <div className="mt-1 text-base font-semibold text-white">{line.recommended.name}</div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-mist-400">
            {PROVIDERS[line.recommended.providerId]?.name}
            {line.recommended.tier ? (
              <span className={`pill ${TIER_STYLES[line.recommended.tier]}`}>{TIER_LABELS[line.recommended.tier]}</span>
            ) : null}
          </div>
          <div className="mt-3 text-2xl font-bold text-white tabular-nums">{formatUsd(line.recommended.monthlyCost)}<span className="text-sm font-medium text-mist-400">/mo</span></div>
          <div className="text-[11px] text-mist-400">After downgrade, caching, batch and routing</div>
        </div>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-slate-200">{line.reason}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className={`pill ${raw.downgrade > 0.005 ? "border-mint-400/40 bg-mint-400/10 text-mint-100" : "border-ink-700 bg-ink-900 text-mist-400"}`}>
          Downgrade {raw.downgrade > 0.005 ? `−${formatUsd(raw.downgrade)}` : "$0"}
        </span>
        <span className={`pill ${raw.caching > 0.005 ? "border-sky-400/40 bg-sky-400/10 text-sky-100" : "border-ink-700 bg-ink-900 text-mist-400"}`}>
          Caching {raw.caching > 0.005 ? `−${formatUsd(raw.caching)}` : "$0"}
        </span>
        <span className={`pill ${raw.batch > 0.005 ? "border-violet-400/40 bg-violet-400/10 text-violet-100" : "border-ink-700 bg-ink-900 text-mist-400"}`}>
          Batch {raw.batch > 0.005 ? `−${formatUsd(raw.batch)}` : "$0"}
        </span>
        <span className={`pill ${raw.routing > 0.005 ? "border-lime-400/40 bg-lime-400/10 text-lime-100" : "border-ink-700 bg-ink-900 text-mist-400"}`}>
          Routing {raw.routing > 0.005 ? `−${formatUsd(raw.routing)}` : "$0"}
        </span>
      </div>

      {line.routing ? (
        <div className="mt-4 rounded-xl border border-lime-400/25 bg-lime-400/[0.05] p-4 text-sm">
          <p className="font-medium text-lime-100">
            Routing split: {Math.round(line.routing.share * 100)}% of requests go to {line.routing.targetModelName};{" "}
            {Math.round((1 - line.routing.share) * 100)}% stay on {line.recommended.name}.
          </p>
          <p className="mt-1 text-xs leading-relaxed text-mist-300">
            <span className="font-medium text-white">Easy requests:</span> {line.routing.easyLabel}.{" "}
            {line.routing.rationale} This saves {formatUsd(line.routing.monthlySaving)}/mo.
          </p>
        </div>
      ) : null}

      <details className="group mt-4">
        <summary className="cursor-pointer text-xs font-medium text-mist-300 transition select-none hover:text-mint-300">
          Step-by-step cost trail, pricing evidence and notes
        </summary>
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-ink-700 bg-ink-950/50 p-4">
            <div className="text-[11px] tracking-wider text-mist-400 uppercase">Cost trail</div>
            <ol className="mt-2 space-y-1.5 text-sm">
              {line.steps.map((s) => (
                <li key={s.label} className="flex items-baseline justify-between gap-3">
                  <span className="text-mist-300">{s.label}</span>
                  <span className="font-medium text-white tabular-nums">{formatUsd(s.monthlyCost)}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-xl border border-ink-700 bg-ink-950/50 p-4">
            <div className="text-[11px] tracking-wider text-mist-400 uppercase">Notes</div>
            {line.notes.length > 0 ? (
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-mist-300">
                {line.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-mist-300">No caveats for this line. All levers that apply are counted.</p>
            )}
          </div>
        </div>
        <OptionTable line={line} />
      </details>
    </article>
  );
}

export default function ReportView({ report }: { report: StoredReport }) {
  const id = report.id;
  const { result } = report.payload;
  const { totals, tier } = result;
  const pctOff = totals.currentMonthly > 0 ? Math.round((totals.selfServeMonthlySavings / totals.currentMonthly) * 100) : 0;
  const stack = result.lines.map((l) => `${l.current.name} (${TASK_LABELS[l.taskType]})`).join(", ");
  const allLeversQuiet = totals.selfServeMonthlySavings < 0.5;

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-end justify-center gap-[3px] rounded-lg bg-mint-400 pb-2" aria-hidden="true">
            <span className="block h-2 w-1 rounded-sm bg-ink-950" />
            <span className="block h-3.5 w-1 rounded-sm bg-ink-950" />
            <span className="block h-1.5 w-1 rounded-sm bg-ink-950" />
            <span className="block h-4.5 w-1 rounded-sm bg-ink-950" />
          </span>
          <span className="text-lg font-bold tracking-tight text-white">Meterline</span>
        </Link>
        <Link href="/#builder" className="btn-ghost">
          Run your own audit →
        </Link>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        {/* ---------- Hero ---------- */}
        <section className="pt-6 pb-8 sm:pt-10">
          <p className="eyebrow">LLM savings report · prices checked {result.priceCheckedOn}</p>
          <h1 className="mt-3 max-w-4xl text-3xl leading-[1.08] font-bold tracking-tight text-white sm:text-5xl">
            {result.headline}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-mist-300 sm:text-lg">{result.message}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <ShareButton />
            <span className="text-xs text-mist-400">Public link. Models, volumes and savings only — no email or company.</span>
          </div>
        </section>

        {/* ---------- Headline numbers ---------- */}
        <section aria-label="Headline numbers" className="grid gap-4 md:grid-cols-3">
          <div className="card p-5 sm:p-6">
            <div className="text-[11px] font-medium tracking-wider text-mist-400 uppercase">Current monthly spend</div>
            <div className="mt-2 text-4xl font-bold tracking-tight text-white tabular-nums sm:text-5xl">
              {formatUsd(totals.currentMonthly)}
            </div>
            <div className="mt-2 text-xs text-mist-400">
              {result.lines.length} {result.lines.length === 1 ? "workload line" : "workload lines"} at published list prices
            </div>
          </div>
          <div className="card p-5 sm:p-6">
            <div className="text-[11px] font-medium tracking-wider text-mist-400 uppercase">Optimised monthly spend</div>
            <div className="mt-2 text-4xl font-bold tracking-tight text-white tabular-nums sm:text-5xl">
              {formatUsd(totals.optimisedMonthly)}
            </div>
            <div className="mt-2 text-xs text-mist-400">
              {totals.selfServeMonthlySavings > 0.5
                ? `${formatUsd(totals.selfServeMonthlySavings)}/mo less (${pctOff}%) from downgrade, caching, batch and routing`
                : "No self-serve lever applies: this is already the efficient price"}
            </div>
          </div>
          <div className="card border-mint-400/40 bg-gradient-to-br from-mint-400/[0.14] to-ink-900 p-5 sm:p-6">
            <div className="text-[11px] font-medium tracking-wider text-mint-300 uppercase">Annual savings</div>
            <div className="mt-2 text-4xl font-bold tracking-tight text-mint-300 tabular-nums sm:text-5xl">
              {formatUsd(totals.annualSavingsWithMeterline)}
            </div>
            <div className="mt-2 text-xs text-mist-300">
              {formatUsd(totals.annualSavings)}/yr from self-serve levers, or {formatUsd(totals.annualSavingsWithMeterline)}/yr with Meterline committed capacity (flat 20% off list price).
            </div>
          </div>
        </section>

        {/* ---------- Meterline strip ---------- */}
        {tier === "high" ? (
          <section
            aria-label="Meterline committed capacity"
            className="mt-5 rounded-2xl border border-mint-400/50 bg-gradient-to-br from-mint-400/[0.16] via-ink-900 to-ink-900 p-5 sm:p-7"
          >
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="max-w-2xl">
                <p className="eyebrow">Savings over $1,000 a month</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Meterline committed capacity fits this workload.
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-mist-300">
                  Meterline sells discounted committed-use API capacity and a routing gateway. On top of the levers
                  above, committed capacity takes a flat <strong className="text-white">20% off list price</strong> on
                  your optimised spend. Here that is {formatUsd(totals.committedDiscount)}/mo more, with no
                  double-counting.
                </p>
              </div>
              <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-2">
                <div className="rounded-xl border border-mint-400/30 bg-ink-950/50 p-4">
                  <div className="text-[11px] tracking-wider text-mist-400 uppercase">Meterline monthly price</div>
                  <div className="mt-1 text-3xl font-bold text-white tabular-nums">{formatUsd(totals.meterlineMonthly)}</div>
                  <div className="text-xs text-mint-300">−{formatUsd(totals.committedDiscount)}/mo committed discount</div>
                </div>
                <div className="rounded-xl border border-mint-400/30 bg-ink-950/50 p-4">
                  <div className="text-[11px] tracking-wider text-mist-400 uppercase">Total monthly saving</div>
                  <div className="mt-1 text-3xl font-bold text-mint-300 tabular-nums">{formatUsd(totals.monthlySavingsWithMeterline)}</div>
                  <div className="text-xs text-mint-300">{formatUsd(totals.annualSavingsWithMeterline)}/yr</div>
                </div>
              </div>
            </div>
            <a href="#lead" className="btn-primary mt-5">
              Get my Meterline price →
            </a>
          </section>
        ) : tier === "medium" ? (
          <section aria-label="Meterline committed capacity" className="mt-5 rounded-2xl border border-ink-700 bg-ink-900/70 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="text-base font-semibold text-white">Meterline committed capacity, on top</h2>
                <p className="mt-1 text-sm leading-relaxed text-mist-300">
                  A flat 20% off list price on the optimised spend takes another {formatUsd(totals.committedDiscount)}/mo
                  off ({formatUsd(totals.meterlineMonthly)}/mo total). It applies last, so it never stacks on savings
                  already counted above.
                </p>
              </div>
              <a href="#lead" className="btn-ghost">
                Ask about committed capacity →
              </a>
            </div>
          </section>
        ) : (
          <section aria-label="What we are not claiming" className="mt-5 rounded-2xl border border-amber-400/30 bg-amber-400/[0.06] p-5 sm:p-6">
            <h2 className="text-base font-semibold text-white">We will not invent savings.</h2>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-mist-300">
              {allLeversQuiet
                ? "Your workload is already at the cheapest list price that meets your bar, and no caching, batch or routing lever applies."
                : `The levers above find under $50 a month on this workload. It is already fairly efficient, so a big model-switch pitch would be dishonest.`}{" "}
              Meterline committed capacity (flat 20% off list price) would take {formatUsd(totals.committedDiscount)}/mo
              off the optimised spend. On a bill this size that is not worth a commitment conversation yet.
            </p>
            <a href="#lead" className="btn-primary mt-4">
              Tell me when prices drop for my stack →
            </a>
          </section>
        )}

        {/* ---------- Chart + lever order ---------- */}
        <section className="mt-5 grid gap-4 lg:grid-cols-5" aria-label="Savings by lever">
          <div className="card p-5 sm:p-6 lg:col-span-3">
            <h2 className="text-base font-semibold text-white">Where the savings come from</h2>
            <p className="mt-1 text-xs text-mist-400">Monthly saving per lever, and share of today’s spend. Bars are scaled to the largest lever.</p>
            <div className="mt-5">
              <LeverChart result={result} />
            </div>
          </div>
          <div className="card p-5 sm:p-6 lg:col-span-2">
            <h2 className="text-base font-semibold text-white">The order we apply levers</h2>
            <ol className="mt-3 space-y-3">
              {result.leverOrder.map((step) => (
                <li key={step.key} className="border-l-2 border-ink-700 pl-3">
                  <div className="text-sm font-medium text-white">{step.label}</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-mist-400">{step.why}</div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- Per-line breakdown ---------- */}
        <section className="mt-10" aria-label="Per-line breakdown">
          <h2 className="text-2xl font-bold tracking-tight text-white">Line-by-line breakdown</h2>
          <p className="mt-1 text-sm text-mist-300">
            Recommended change, savings and the reason for each workload line. Open a line for its cost trail and the
            top three model options.
          </p>
          <div className="mt-5 space-y-4">
            {result.lines.map((line, i) => (
              <LineCard key={line.lineId} line={line} index={i} />
            ))}
          </div>
        </section>

        {/* ---------- Lead capture ---------- */}
        <section id="lead" className="mt-10 scroll-mt-6" aria-label="Get the report">
          <div className="card p-5 sm:p-7">
            <div className="grid gap-6 lg:grid-cols-2">
              <div>
                <p className="eyebrow">{tier === "low" ? "Price-drop alerts" : "Save this report"}</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
                  {tier === "low" ? "Tell me when prices drop for my stack" : "Get this report by email"}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-mist-300">
                  {tier === "low"
                    ? "Prices change often. Leave your email and we will message you when a model in this stack changes price or a cheaper option appears that fits."
                    : "We will send a link to this report and tell you when a model in this stack changes price. No newsletter."}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-mist-400">
                  Stack: {stack}. Your email and company are stored privately and never appear on this public page.
                </p>
              </div>
              <div>
                <LeadForm key={tier} reportId={id} mode={tier === "low" ? "alerts" : "report"} stack={stack} />
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Methodology ---------- */}
        <section id="methodology" className="mt-10 scroll-mt-6" aria-label="Methodology">
          <div className="card p-5 sm:p-7">
            <h2 className="text-xl font-bold tracking-tight text-white">Methodology and assumptions</h2>
            <p className="mt-1 text-sm text-mist-300">
              Cost maths is deterministic code. No LLM is used to price, rank or recommend models. Prices checked{" "}
              {result.priceCheckedOn}.
            </p>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              {result.assumptions.map((a) => (
                <div key={a.label} className="rounded-xl border border-ink-700 bg-ink-950/50 p-4">
                  <dt className="text-sm font-medium text-white">{a.label}</dt>
                  <dd className="mt-1 text-xs leading-relaxed text-mist-300">{a.value}</dd>
                </div>
              ))}
            </dl>
            <h3 className="mt-6 text-sm font-semibold text-white">Official pricing pages</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {PROVIDER_IDS.map((pid) => (
                <li key={pid}>
                  <a
                    className="pill border-ink-600 bg-ink-800 text-mist-300 transition hover:border-mint-400/50 hover:text-mint-300"
                    href={PROVIDERS[pid].pricingUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    {PROVIDERS[pid].name} pricing ↗
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-mist-400">
              Estimates use published list prices and average token counts you provide. Actual bills vary with traffic
              mix, retries, context length and provider pricing changes. Quality-tier placements are backed by public
              benchmarks and linked next to each option.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink-800/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-xs text-mist-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Meterline · LLM Cost Optimizer · Report {id.slice(0, 8)}</p>
          <p>Prices checked {result.priceCheckedOn}. Estimates, not quotes.</p>
        </div>
      </footer>
    </div>
  );
}
