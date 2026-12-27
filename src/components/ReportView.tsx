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
import BrandMark from "./BrandMark";
import LeadForm from "./LeadForm";
import ShareButton from "./ShareButton";

const TIER_STYLES: Record<Tier, string> = {
  frontier: "border-signal/50 bg-signal/10 text-signal-deep",
  mid: "border-forest/40 bg-forest/[0.08] text-forest",
  budget: "border-ochre/40 bg-ochre/[0.08] text-ochre",
};

const LEVER_ROWS = [
  { key: "downgrade", label: "Downgrade", hint: "Model change", bar: "bg-signal", barText: "text-ink" },
  { key: "caching", label: "Caching", hint: "Repeated prefix", bar: "bg-forest", barText: "text-bone" },
  { key: "batch", label: "Batch", hint: "24h window", bar: "bg-ochre", barText: "text-bone" },
  { key: "routing", label: "Routing", hint: "Easy requests", bar: "bg-ink", barText: "text-bone" },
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
            <div key={l.key} className="grid grid-cols-[88px_1fr_84px] items-center gap-3">
              <div>
                <div className="text-sm font-semibold text-ink">{l.label}</div>
                <div className="font-mono text-[9.5px] tracking-[0.06em] text-quiet uppercase">{l.hint}</div>
              </div>
              <div className="h-8 overflow-hidden rounded-[2px] bg-paper-2">
                {width > 0 ? (
                  <div
                    className={`flex h-full items-center rounded-[2px] ${l.bar} px-2 font-mono text-[10px] font-semibold ${l.barText}`}
                    style={{ width: `${width}%` }}
                  >
                    {width > 18 ? formatPercent(share, 0) : ""}
                  </div>
                ) : (
                  <div className="flex h-full items-center px-2 font-mono text-[10px] tracking-[0.08em] text-quiet uppercase">
                    No saving
                  </div>
                )}
              </div>
              <div className="text-right font-mono text-sm font-semibold text-ink tabular-nums">
                {value > 0.005 ? `−${formatUsd(value)}` : "$0"}
              </div>
            </div>
          );
        })}
        <div className="grid grid-cols-[88px_1fr_84px] items-center gap-3 border-t border-ink/15 pt-3">
          <div className="font-serif text-sm font-bold text-ink">Total</div>
          <div className="text-[11px] leading-snug text-quiet">
            Self-serve levers, before Meterline committed capacity
          </div>
          <div className="text-right font-mono text-sm font-bold text-forest tabular-nums">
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
          <tr className="font-mono text-[10px] tracking-[0.14em] text-quiet uppercase">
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
            <tr key={opt.modelId} className="border-t border-ink/10 align-top">
              <td className="py-3 pr-3">
                <div className="font-serif text-[15px] font-semibold text-ink">
                  {opt.name}
                  {opt.isCurrent ? (
                    <span className="ml-2 rounded-[2px] border border-ink/25 px-1.5 py-0.5 align-middle font-mono text-[9px] font-medium tracking-[0.08em] text-quiet uppercase">
                      Current
                    </span>
                  ) : null}
                </div>
                <div className="font-mono text-[10px] tracking-[0.06em] text-quiet uppercase">
                  {PROVIDERS[opt.providerId]?.name}
                </div>
              </td>
              <td className="py-3 pr-3">
                <span className={`pill ${TIER_STYLES[opt.tier]}`}>{TIER_LABELS[opt.tier]}</span>
              </td>
              <td className="py-3 pr-3 text-right font-semibold text-ink tabular-nums">{formatUsd(opt.monthlyCost)}</td>
              <td
                className={`py-3 pr-3 text-right tabular-nums ${
                  opt.savingsVsCurrent > 0.005 ? "font-semibold text-forest" : opt.savingsVsCurrent < -0.005 ? "font-semibold text-signal-deep" : "text-quiet"
                }`}
              >
                {opt.savingsVsCurrent > 0.005
                  ? `−${formatUsd(opt.savingsVsCurrent)}`
                  : opt.savingsVsCurrent < -0.005
                    ? `+${formatUsd(-opt.savingsVsCurrent)}`
                    : "—"}
              </td>
              <td className="max-w-[260px] py-3 text-xs leading-relaxed text-quiet">
                {opt.tradeoff}
                <span className="mt-1 block text-[11px] text-quiet">
                  {opt.evidence}{" "}
                  <a
                    href={opt.sourceUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="font-semibold text-signal-deep underline underline-offset-2 hover:text-ink"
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
    <article className="card overflow-hidden p-0" aria-labelledby={`line-${index}-title`}>
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/10 p-5 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill border-ink/25 text-quiet">Line {String(index + 1).padStart(2, "0")}</span>
            <span className="pill border-ink/25 text-quiet">{TASK_LABELS[line.taskType]}</span>
            <span className="pill border-ink/25 text-quiet">{QUALITY_LABELS[line.qualityRequirement]}</span>
          </div>
          <h3 id={`line-${index}-title`} className="display mt-3 text-2xl text-ink sm:text-3xl">
            {line.name}
          </h3>
        </div>
        <div className="text-right">
          <div className="font-mono text-[10px] tracking-[0.16em] text-quiet uppercase">Saving</div>
          <div className={`fig mt-1 text-3xl font-bold sm:text-4xl ${hasSavings ? "text-forest" : "text-quiet"}`}>
            {hasSavings ? formatUsd(raw.total) : "$0"}
            <span className="font-sans text-xs font-medium tracking-normal text-quiet">/mo</span>
          </div>
          {hasSavings ? (
            <div className="font-mono text-[10px] tracking-[0.08em] text-quiet uppercase">{todayPct}% of this line</div>
          ) : null}
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-stretch">
          <div className="rounded-[2px] border border-ink/15 bg-paper/60 p-4">
            <div className="font-mono text-[10px] tracking-[0.16em] text-quiet uppercase">Today</div>
            <div className="mt-1.5 font-serif text-lg font-semibold text-ink">{line.current.name}</div>
            <div className="font-mono text-[10px] tracking-[0.06em] text-quiet uppercase">
              {PROVIDERS[line.current.providerId]?.name}
            </div>
            <div className="fig mt-3 text-3xl font-bold text-ink tabular-nums">
              {formatUsd(line.current.monthlyCost)}
              <span className="font-sans text-xs font-medium tracking-normal text-quiet">/mo</span>
            </div>
            <div className="mt-0.5 text-[11px] text-quiet">List prices, no levers</div>
          </div>
          <div className="flex items-center justify-center" aria-hidden="true">
            <span className="hidden font-serif text-2xl text-signal-deep sm:inline">→</span>
            <span className="font-mono text-[10px] tracking-[0.14em] text-quiet uppercase sm:hidden">becomes</span>
          </div>
          <div
            className={`rounded-[2px] border p-4 ${
              hasSavings ? "border-forest/45 bg-forest/[0.05]" : "border-ink/15 bg-paper/60"
            }`}
          >
            <div className={`font-mono text-[10px] tracking-[0.16em] uppercase ${hasSavings ? "text-forest" : "text-quiet"}`}>
              Recommended
            </div>
            <div className="mt-1.5 font-serif text-lg font-semibold text-ink">{line.recommended.name}</div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.06em] text-quiet uppercase">
              {PROVIDERS[line.recommended.providerId]?.name}
              {line.recommended.tier ? (
                <span className={`pill ${TIER_STYLES[line.recommended.tier]}`}>{TIER_LABELS[line.recommended.tier]}</span>
              ) : null}
            </div>
            <div className="fig mt-3 text-3xl font-bold text-ink tabular-nums">
              {formatUsd(line.recommended.monthlyCost)}
              <span className="font-sans text-xs font-medium tracking-normal text-quiet">/mo</span>
            </div>
            <div className="mt-0.5 text-[11px] text-quiet">After downgrade, caching, batch and routing</div>
          </div>
        </div>

        <p className="mt-5 max-w-4xl text-sm leading-relaxed text-ink-3">{line.reason}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          <span
            className={`pill ${
              raw.downgrade > 0.005 ? "border-signal/50 bg-signal/10 text-signal-deep" : "border-ink/15 text-quiet"
            }`}
          >
            Downgrade {raw.downgrade > 0.005 ? `−${formatUsd(raw.downgrade)}` : "$0"}
          </span>
          <span
            className={`pill ${
              raw.caching > 0.005 ? "border-forest/40 bg-forest/[0.08] text-forest" : "border-ink/15 text-quiet"
            }`}
          >
            Caching {raw.caching > 0.005 ? `−${formatUsd(raw.caching)}` : "$0"}
          </span>
          <span
            className={`pill ${
              raw.batch > 0.005 ? "border-ochre/40 bg-ochre/[0.08] text-ochre" : "border-ink/15 text-quiet"
            }`}
          >
            Batch {raw.batch > 0.005 ? `−${formatUsd(raw.batch)}` : "$0"}
          </span>
          <span
            className={`pill ${
              raw.routing > 0.005 ? "border-ink/40 bg-ink text-bone" : "border-ink/15 text-quiet"
            }`}
          >
            Routing {raw.routing > 0.005 ? `−${formatUsd(raw.routing)}` : "$0"}
          </span>
        </div>

        {line.routing ? (
          <div className="mt-4 rounded-[2px] border border-ink/15 border-l-[3px] border-l-signal bg-paper/60 p-4 text-sm">
            <p className="font-semibold text-ink">
              Routing split: {Math.round(line.routing.share * 100)}% of requests go to {line.routing.targetModelName};{" "}
              {Math.round((1 - line.routing.share) * 100)}% stay on {line.recommended.name}.
            </p>
            <p className="mt-1 text-xs leading-relaxed text-quiet">
              <span className="font-semibold text-ink">Easy requests:</span> {line.routing.easyLabel}.{" "}
              {line.routing.rationale} This saves {formatUsd(line.routing.monthlySaving)}/mo.
            </p>
          </div>
        ) : null}

        <details className="ledger-details mt-5 border-t border-ink/10 pt-4">
          <summary className="cursor-pointer font-mono text-[10.5px] font-semibold tracking-[0.12em] text-quiet uppercase transition select-none hover:text-signal-deep">
            <span className="chev mr-2" aria-hidden="true">
              ▸
            </span>
            Step-by-step cost trail, pricing evidence and notes
          </summary>
          <div className="mt-3 grid gap-4 lg:grid-cols-2">
            <div className="rounded-[2px] border border-ink/15 bg-paper/60 p-4">
              <div className="font-mono text-[10px] tracking-[0.16em] text-quiet uppercase">Cost trail</div>
              <ol className="mt-2.5 space-y-1.5 text-sm">
                {line.steps.map((s) => (
                  <li key={s.label} className="flex items-baseline justify-between gap-3">
                    <span className="text-quiet">{s.label}</span>
                    <span className="font-semibold text-ink tabular-nums">{formatUsd(s.monthlyCost)}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-[2px] border border-ink/15 bg-paper/60 p-4">
              <div className="font-mono text-[10px] tracking-[0.16em] text-quiet uppercase">Notes</div>
              {line.notes.length > 0 ? (
                <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-quiet">
                  {line.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2.5 text-xs text-quiet">
                  No caveats for this line. All levers that apply are counted.
                </p>
              )}
            </div>
          </div>
          <OptionTable line={line} />
        </details>
      </div>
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
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-ink/15 bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <BrandMark />
            <span className="flex items-baseline gap-3">
              <span className="font-serif text-[22px] leading-none font-bold tracking-[-0.02em] text-ink">Meterline</span>
              <span className="hidden font-mono text-[10px] tracking-[0.18em] text-quiet uppercase sm:inline">
                LLM Cost Optimizer
              </span>
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <ShareButton />
            <Link href="/#builder" className="btn-ink px-3.5 py-2 text-xs">
              Run your own audit <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
        <div className="ticks" aria-hidden="true" />
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 sm:px-6">
        {/* ---------- Statement hero ---------- */}
        <section className="pt-10 pb-8 sm:pt-14">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <p className="eyebrow flex items-center gap-2.5">
              <span className="inline-block h-2 w-2 shrink-0 bg-signal" aria-hidden="true" />
              LLM savings statement · No. {id.slice(0, 8).toUpperCase()}
            </p>
            <p className="font-mono text-[10px] tracking-[0.14em] text-quiet uppercase">
              Prices checked {result.priceCheckedOn}
            </p>
          </div>
          <h1 className="display mt-4 max-w-4xl text-4xl leading-[1.02] text-ink sm:text-6xl">{result.headline}</h1>
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-quiet sm:text-lg">{result.message}</p>
          <p className="mt-5 text-xs text-quiet">
            Public link. Models, volumes and savings only — no email or company. Use “Copy share link” to pass this
            statement on.
          </p>
        </section>

        {/* ---------- Headline numbers ---------- */}
        <section
          aria-label="Headline numbers"
          className="grid gap-px overflow-hidden rounded-[3px] border border-ink/15 bg-ink/15 md:grid-cols-3"
        >
          <div className="bg-bone p-5 sm:p-7">
            <div className="font-mono text-[10px] font-semibold tracking-[0.16em] text-quiet uppercase">
              Current monthly spend
            </div>
            <div className="fig mt-3 text-5xl font-bold text-ink tabular-nums sm:text-6xl">
              {formatUsd(totals.currentMonthly)}
            </div>
            <div className="mt-3 text-xs leading-relaxed text-quiet">
              {result.lines.length} {result.lines.length === 1 ? "workload line" : "workload lines"} at published list
              prices
            </div>
          </div>
          <div className="bg-bone p-5 sm:p-7">
            <div className="font-mono text-[10px] font-semibold tracking-[0.16em] text-quiet uppercase">
              Optimised monthly spend
            </div>
            <div className="fig mt-3 text-5xl font-bold text-ink tabular-nums sm:text-6xl">
              {formatUsd(totals.optimisedMonthly)}
            </div>
            <div className="mt-3 text-xs leading-relaxed text-quiet">
              {totals.selfServeMonthlySavings > 0.5
                ? `${formatUsd(totals.selfServeMonthlySavings)}/mo less (${pctOff}%) from downgrade, caching, batch and routing`
                : "No self-serve lever applies: this is already the efficient price"}
            </div>
          </div>
          <div className="on-dark bg-ink p-5 text-bone sm:p-7">
            <div className="font-mono text-[10px] font-semibold tracking-[0.16em] text-signal-2 uppercase">
              Annual savings
            </div>
            <div className="fig mt-3 text-5xl font-bold text-signal tabular-nums sm:text-6xl">
              {formatUsd(totals.annualSavingsWithMeterline)}
            </div>
            <div className="mt-3 text-xs leading-relaxed text-bone/60">
              {formatUsd(totals.annualSavings)}/yr from self-serve levers, or {formatUsd(totals.annualSavingsWithMeterline)}
              /yr with Meterline committed capacity (flat 20% off list price).
            </div>
          </div>
        </section>

        {/* ---------- Meterline strip ---------- */}
        {tier === "high" ? (
          <section aria-label="Meterline committed capacity" className="card-ink on-dark mt-5 overflow-hidden">
            <div className="ticks-dark" aria-hidden="true" />
            <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <p className="eyebrow-light">Savings over $1,000 a month</p>
                <h2 className="display mt-3 text-3xl text-bone sm:text-4xl sm:leading-[1.04]">
                  Meterline committed capacity fits this workload.
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-bone/65">
                  Meterline sells discounted committed-use API capacity and a routing gateway. On top of the levers
                  above, committed capacity takes a flat <strong className="font-semibold text-bone">20% off list price</strong>{" "}
                  on your optimised spend. Here that is {formatUsd(totals.committedDiscount)}/mo more, with no
                  double-counting.
                </p>
                <a href="#lead" className="btn-primary mt-6">
                  Book a call with Meterline <span aria-hidden="true">→</span>
                </a>
              </div>
              <div className="grid gap-px border border-bone/15 bg-bone/15 sm:grid-cols-2 lg:col-span-5">
                <div className="bg-ink p-4 sm:p-5">
                  <div className="font-mono text-[10px] tracking-[0.14em] text-bone/45 uppercase">
                    Meterline monthly price
                  </div>
                  <div className="fig mt-2 text-4xl font-bold text-bone tabular-nums">
                    {formatUsd(totals.meterlineMonthly)}
                  </div>
                  <div className="mt-1 text-xs text-signal-2">
                    −{formatUsd(totals.committedDiscount)}/mo committed discount
                  </div>
                </div>
                <div className="bg-ink p-4 sm:p-5">
                  <div className="font-mono text-[10px] tracking-[0.14em] text-bone/45 uppercase">
                    Total monthly saving
                  </div>
                  <div className="fig mt-2 text-4xl font-bold text-signal-2 tabular-nums">
                    {formatUsd(totals.monthlySavingsWithMeterline)}
                  </div>
                  <div className="mt-1 text-xs text-bone/55">{formatUsd(totals.annualSavingsWithMeterline)}/yr</div>
                </div>
              </div>
            </div>
          </section>
        ) : tier === "medium" ? (
          <section
            aria-label="Meterline committed capacity"
            className="mt-5 rounded-[3px] border border-ink/15 border-l-[3px] border-l-signal bg-bone p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div className="max-w-2xl">
                <p className="eyebrow">On top of the levers</p>
                <h2 className="mt-2 font-serif text-xl font-semibold text-ink sm:text-2xl">
                  Meterline committed capacity, on top
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-quiet">
                  A flat 20% off list price on the optimised spend takes another {formatUsd(totals.committedDiscount)}/mo
                  off ({formatUsd(totals.meterlineMonthly)}/mo total). It applies last, so it never stacks on savings
                  already counted above.
                </p>
              </div>
              <a href="#lead" className="btn-ghost shrink-0">
                Ask about committed capacity <span aria-hidden="true">→</span>
              </a>
            </div>
          </section>
        ) : (
          <section
            aria-label="What we are not claiming"
            className="mt-5 rounded-[3px] border border-ochre/40 border-l-[3px] border-l-ochre bg-bone p-5 sm:p-6"
          >
            <p className="font-mono text-[10px] font-semibold tracking-[0.16em] text-ochre uppercase">An honest read</p>
            <h2 className="mt-2 font-serif text-xl font-semibold text-ink sm:text-2xl">We will not invent savings.</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-quiet">
              {allLeversQuiet
                ? "Your workload is already at the cheapest list price that meets your bar, and no caching, batch or routing lever applies."
                : `The levers above find under $50 a month on this workload. It is already fairly efficient, so a big model-switch pitch would be dishonest.`}{" "}
              Meterline committed capacity (flat 20% off list price) would take {formatUsd(totals.committedDiscount)}/mo
              off the optimised spend. On a bill this size that is not worth a commitment conversation yet.
            </p>
            <a href="#lead" className="btn-primary mt-5">
              Tell me when prices drop for my stack <span aria-hidden="true">→</span>
            </a>
          </section>
        )}

        {/* ---------- Chart + lever order ---------- */}
        <section className="mt-5 grid gap-4 lg:grid-cols-12" aria-label="Savings by lever">
          <div className="card p-5 sm:p-6 lg:col-span-7">
            <p className="eyebrow">The breakdown</p>
            <h2 className="mt-2 font-serif text-xl font-semibold text-ink sm:text-2xl">Where the savings come from</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-quiet">
              Monthly saving per lever, and share of today’s spend. Bars are scaled to the largest lever.
            </p>
            <div className="mt-6">
              <LeverChart result={result} />
            </div>
          </div>
          <div className="card-ink on-dark p-5 sm:p-6 lg:col-span-5">
            <p className="eyebrow-light">The rules</p>
            <h2 className="mt-2 font-serif text-xl font-semibold text-bone sm:text-2xl">The order we apply levers</h2>
            <ol className="mt-5 space-y-4">
              {result.leverOrder.map((step, i) => (
                <li
                  key={step.key}
                  className="grid grid-cols-[26px_1fr] gap-3 border-t border-bone/10 pt-4 first:border-t-0 first:pt-0"
                >
                  <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-signal-2">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-bone">{step.label}</div>
                    <div className="mt-0.5 text-xs leading-relaxed text-bone/55">{step.why}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- Per-line breakdown ---------- */}
        <section className="mt-12" aria-label="Per-line breakdown">
          <p className="eyebrow">Line items</p>
          <h2 className="display mt-2 text-3xl text-ink sm:text-4xl">Line by line.</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-quiet">
            Recommended change, savings and the reason for each workload line. Open a line for its cost trail and the
            top three model options.
          </p>
          <div className="mt-6 space-y-4">
            {result.lines.map((line, i) => (
              <LineCard key={line.lineId} line={line} index={i} />
            ))}
          </div>
        </section>

        {/* ---------- Lead capture ---------- */}
        <section id="lead" className="mt-12 scroll-mt-4" aria-label="Get the report">
          <div className="grid overflow-hidden rounded-[3px] border border-ink/15 lg:grid-cols-2">
            <div className="on-dark bg-ink p-6 text-bone sm:p-8">
              <p className="eyebrow-light">{tier === "low" ? "Price-drop alerts" : tier === "high" ? "Book a call" : "Save this report"}</p>
              <h2 className="display mt-3 text-3xl text-bone sm:text-4xl sm:leading-[1.04]">
                {tier === "low"
                  ? "Tell me when prices drop for my stack"
                  : tier === "high"
                    ? "Talk to Meterline about this workload"
                    : "Get this report by email"}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-bone/65">
                {tier === "low"
                  ? "Prices change often. Leave your email and we will message you when a model in this stack changes price or a cheaper option appears that fits."
                  : tier === "high"
                    ? "Leave your email and we will send this report, then reply to set up a 20-minute call to price committed capacity for this workload. No newsletter."
                    : "We will send a link to this report and tell you when a model in this stack changes price. No newsletter."}
              </p>
              <div className="ticks-dark mt-6" aria-hidden="true" />
              <p className="mt-4 font-mono text-[10px] leading-relaxed tracking-[0.04em] text-bone/40 uppercase">
                Stack: {stack}. Your email and company are stored privately and never appear on this public page.
              </p>
            </div>
            <div className="bg-bone p-6 sm:p-8">
              <LeadForm key={tier} reportId={id} mode={tier === "low" ? "alerts" : "report"} stack={stack} />
            </div>
          </div>
        </section>

        {/* ---------- Methodology ---------- */}
        <section id="methodology" className="mt-12 scroll-mt-4" aria-label="Methodology">
          <div className="card p-5 sm:p-8">
            <p className="eyebrow">Footnotes</p>
            <h2 className="display mt-2 text-2xl text-ink sm:text-3xl">Methodology, in the open.</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-quiet">
              Cost maths is deterministic code. No LLM is used to price, rank or recommend models. Prices checked{" "}
              {result.priceCheckedOn}.
            </p>
            <dl className="mt-6 grid gap-px border border-ink/15 bg-ink/15 sm:grid-cols-2">
              {result.assumptions.map((a) => (
                <div key={a.label} className="bg-bone p-4">
                  <dt className="text-sm font-semibold text-ink">{a.label}</dt>
                  <dd className="mt-1 text-xs leading-relaxed text-quiet">{a.value}</dd>
                </div>
              ))}
            </dl>
            <h3 className="mt-7 font-mono text-[10px] font-semibold tracking-[0.16em] text-quiet uppercase">
              Official pricing pages
            </h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {PROVIDER_IDS.map((pid) => (
                <li key={pid}>
                  <a
                    className="pill border-ink/20 text-quiet transition hover:border-signal-deep hover:text-signal-deep"
                    href={PROVIDERS[pid].pricingUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    {PROVIDERS[pid].name} pricing ↗
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-5 max-w-4xl text-xs leading-relaxed text-quiet">
              Estimates use published list prices and average token counts you provide. Actual bills vary with traffic
              mix, retries, context length and provider pricing changes. Quality-tier placements are backed by public
              benchmarks and linked next to each option.
            </p>
          </div>
        </section>
      </main>

      <footer className="on-dark border-t border-bone/10 bg-ink text-bone/50">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-7 font-mono text-[10.5px] tracking-[0.06em] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Meterline · LLM Cost Optimizer · Report {id.slice(0, 8)}</p>
          <p>Prices checked {result.priceCheckedOn}. Estimates, not quotes.</p>
        </div>
      </footer>
    </div>
  );
}
