import BrandMark from "@/components/BrandMark";
import WorkloadBuilder from "@/components/WorkloadBuilder";
import { MODELS, PRICE_CHECKED_ON, PROVIDERS, PROVIDER_IDS, modelsByProvider } from "@/lib/catalog";

const STEPS = [
  {
    n: "1",
    title: "Model downgrade",
    body: "We compare every model in the same task type whose quality tier meets your bar, and keep the cheapest.",
  },
  {
    n: "2",
    title: "Prompt caching",
    body: "The repeated prefix of your input is priced at the selected model’s real cache-read and cache-write rates.",
  },
  {
    n: "3",
    title: "Batch pricing",
    body: "Only the share of requests that can wait goes to the batch API, at the provider’s published batch price.",
  },
  {
    n: "4",
    title: "Smart routing",
    body: "A stated share of easy requests goes to a small model. The rest keeps the stronger, already-optimised model.",
  },
  {
    n: "5",
    title: "Committed capacity",
    body: "Meterline takes a flat 20% off list price on the optimised spend. It applies last, so nothing is counted twice.",
  },
];

const FLAGSHIPS = PROVIDER_IDS.map(
  (id) => modelsByProvider(id).find((m) => m.slots.includes("flagship")) ?? modelsByProvider(id)[0],
).filter(Boolean);

export default function Home() {
  const providerCount = PROVIDER_IDS.length;
  const modelCount = MODELS.length;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-ink/15 bg-paper">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-3">
            <BrandMark />
            <span className="flex items-baseline gap-3">
              <span className="font-serif text-[22px] leading-none font-bold tracking-[-0.02em] text-ink">
                Meterline
              </span>
              <span className="hidden font-mono text-[10px] tracking-[0.18em] text-quiet uppercase sm:inline">
                LLM Cost Optimizer
              </span>
            </span>
          </a>
          <nav aria-label="Page sections" className="flex items-center gap-2 sm:gap-6">
            <a
              className="hidden font-mono text-[11px] tracking-[0.14em] text-quiet uppercase transition hover:text-ink sm:inline"
              href="#builder"
            >
              01 / Audit
            </a>
            <a
              className="hidden font-mono text-[11px] tracking-[0.14em] text-quiet uppercase transition hover:text-ink sm:inline"
              href="#how"
            >
              02 / Method
            </a>
            <a href="#builder" className="btn-ink px-3.5 py-2 text-xs">
              Run audit <span aria-hidden="true">→</span>
            </a>
          </nav>
        </div>
        <div className="ticks" aria-hidden="true" />
      </header>

      <main id="top" className="flex-1">
        {/* ---------- Hero ---------- */}
        <section className="border-b border-ink/15">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-12 pb-14 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:pt-20 lg:pb-20">
            <div className="lg:col-span-7">
              <p className="eyebrow flex items-center gap-2.5">
                <span className="inline-block h-2 w-2 shrink-0 bg-signal" aria-hidden="true" />
                Free LLM cost audit — no sign-up to see results
              </p>
              <h1 className="display mt-5 text-[2.65rem] leading-[0.98] text-ink sm:text-6xl xl:text-[4.6rem]">
                Find out what your LLM stack{" "}
                <em className="font-normal text-signal-deep italic">really</em> costs — and what it{" "}
                <em className="font-normal text-signal-deep italic">should</em> cost.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-quiet sm:text-lg">
                Describe your workload in plain English. Get an instant statement: what you spend today, cheaper
                models that still meet your quality bar, the pricing levers you are missing, and your monthly and
                annual savings.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
                <a href="#builder" className="btn-primary px-6 py-3.5 text-[15px]">
                  Audit my workload <span aria-hidden="true">→</span>
                </a>
                <a
                  href="#how"
                  className="inline-flex items-center gap-2 border-b border-ink/30 pb-1 text-sm font-semibold text-ink transition hover:border-signal-deep hover:text-signal-deep"
                >
                  See how the maths works <span aria-hidden="true">↘</span>
                </a>
              </div>

              <dl className="mt-11 grid grid-cols-2 gap-px border border-ink/15 bg-ink/15 sm:grid-cols-4">
                <div className="bg-paper p-3.5 sm:p-4">
                  <dt className="font-mono text-[9.5px] tracking-[0.14em] text-quiet uppercase">Providers</dt>
                  <dd className="fig mt-1.5 text-2xl font-bold text-ink sm:text-3xl">{providerCount}</dd>
                </div>
                <div className="bg-paper p-3.5 sm:p-4">
                  <dt className="font-mono text-[9.5px] tracking-[0.14em] text-quiet uppercase">Models priced</dt>
                  <dd className="fig mt-1.5 text-2xl font-bold text-ink sm:text-3xl">{modelCount}</dd>
                </div>
                <div className="bg-paper p-3.5 sm:p-4">
                  <dt className="font-mono text-[9.5px] tracking-[0.14em] text-quiet uppercase">Prices checked</dt>
                  <dd className="fig mt-1.5 text-2xl font-bold text-ink sm:text-3xl">{PRICE_CHECKED_ON}</dd>
                </div>
                <div className="bg-paper p-3.5 sm:p-4">
                  <dt className="font-mono text-[9.5px] tracking-[0.14em] text-quiet uppercase">LLMs in cost maths</dt>
                  <dd className="fig mt-1.5 text-2xl font-bold text-ink sm:text-3xl">None</dd>
                </div>
              </dl>
            </div>

            {/* Price tape */}
            <div className="lg:col-span-5">
              <div className="card-ink on-dark flex h-full flex-col overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b border-bone/10 px-5 py-3.5">
                  <span className="font-mono text-[10px] font-semibold tracking-[0.2em] text-signal-2 uppercase">
                    Price tape / Flagships
                  </span>
                  <span className="font-mono text-[10px] tracking-[0.12em] text-bone/45 uppercase">
                    USD per 1M tokens
                  </span>
                </div>
                <div className="ticks-dark" aria-hidden="true" />
                <table className="w-full text-left">
                  <caption className="sr-only">Flagship list prices per provider</caption>
                  <thead>
                    <tr className="font-mono text-[10px] tracking-[0.14em] text-bone/40 uppercase">
                      <th scope="col" className="px-5 pt-3 pb-2 font-medium">
                        Model
                      </th>
                      <th scope="col" className="px-3 pt-3 pb-2 text-right font-medium">
                        In
                      </th>
                      <th scope="col" className="px-5 pt-3 pb-2 text-right font-medium">
                        Out
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {FLAGSHIPS.map((m) => (
                      <tr key={m.id} className="border-t border-bone/10">
                        <td className="px-5 py-3">
                          <div className="font-serif text-[15px] font-semibold text-bone">{m.name}</div>
                          <div className="font-mono text-[10px] tracking-[0.08em] text-bone/45 uppercase">
                            {PROVIDERS[m.providerId].name}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-sm text-bone tabular-nums">
                          ${m.rates.input}
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-sm text-signal-2 tabular-nums">
                          ${m.rates.output}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="mt-auto flex items-center justify-between gap-3 border-t border-bone/10 bg-ink-2 px-5 py-3 font-mono text-[10px] tracking-[0.1em] text-bone/50 uppercase">
                  <span>
                    {FLAGSHIPS.length} of {modelCount} models on file
                  </span>
                  <span>Checked {PRICE_CHECKED_ON}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Provider strip ---------- */}
        <div className="border-b border-ink/15 bg-paper-2">
          <div className="mx-auto flex max-w-7xl items-center gap-x-7 gap-y-2 overflow-x-auto px-4 py-3 font-mono text-[10.5px] tracking-[0.14em] text-quiet uppercase sm:px-6 lg:px-8">
            <span className="shrink-0 font-semibold text-ink">Providers on file</span>
            {PROVIDER_IDS.map((id) => (
              <span key={id} className="flex shrink-0 items-center gap-2.5">
                <span className="inline-block h-1 w-1 bg-signal-deep" aria-hidden="true" />
                {PROVIDERS[id].name}
              </span>
            ))}
          </div>
        </div>

        {/* ---------- Audit builder ---------- */}
        <section
          id="builder"
          className="mx-auto max-w-7xl scroll-mt-4 px-4 pt-14 pb-4 sm:px-6 lg:px-8 lg:pt-20"
        >
          <div className="mb-7 grid gap-4 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="eyebrow">01 — The audit</p>
              <h2 className="display mt-3 text-3xl text-ink sm:text-[2.6rem] sm:leading-[1.02]">
                Put your workload on the record.
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-quiet lg:col-span-4">
              Describe it in plain English or type the numbers yourself. You review every field before any cost is
              calculated, and the form stays saved in this browser.
            </p>
          </div>
          <WorkloadBuilder />
        </section>

        {/* ---------- Method band ---------- */}
        <section id="how" className="on-dark mt-12 scroll-mt-4 bg-ink text-bone">
          <div className="dotgrid">
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
              <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
                <div className="lg:col-span-8">
                  <p className="eyebrow-light">02 — The method</p>
                  <h2 className="display mt-3 text-3xl text-bone sm:text-5xl sm:leading-[1.02]">
                    Five levers. One order.{" "}
                    <em className="font-normal text-signal-2 italic">Nothing counted twice.</em>
                  </h2>
                </div>
                <p className="text-sm leading-relaxed text-bone/60 lg:col-span-4">
                  Each lever acts only on what the previous one left behind. Caching is priced on the model we
                  recommend, not the one you leave. Batch applies only to the share that can wait. Routing touches
                  only the easy share. The committed discount comes last.
                </p>
              </div>

              <ol className="mt-12 grid gap-px border border-bone/10 bg-bone/10 sm:grid-cols-2 lg:grid-cols-5">
                {STEPS.map((s) => (
                  <li key={s.n} className="flex flex-col bg-ink p-5 lg:p-6">
                    <span className="fig text-4xl font-bold text-signal-2">
                      {s.n.padStart(2, "0")}
                    </span>
                    <span className="mt-4 mb-4 block h-px w-8 bg-bone/20" aria-hidden="true" />
                    <h3 className="font-serif text-lg leading-snug font-semibold text-bone">{s.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-bone/60">{s.body}</p>
                  </li>
                ))}
              </ol>

              <div className="mt-12 grid gap-px border border-bone/10 bg-bone/10 lg:grid-cols-2">
                <div className="bg-ink p-6 lg:p-7">
                  <p className="eyebrow-light">Evidence / Tiers</p>
                  <h3 className="mt-3 font-serif text-xl font-semibold text-bone">
                    Quality tiers backed by public benchmarks
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-bone/60">
                    Every model sits in a tier (frontier, mid or budget) for each of six task types. Each placement
                    links to a public leaderboard, benchmark or provider doc. “Must stay frontier” only compares
                    frontier models; “cheapest that works” compares everything.
                  </p>
                </div>
                <div className="bg-ink p-6 lg:p-7">
                  <p className="eyebrow-light">Evidence / Prices</p>
                  <h3 className="mt-3 font-serif text-xl font-semibold text-bone">
                    Every price traced to an official page
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-bone/60">
                    List prices, cache prices and batch discounts come from provider pricing pages, checked{" "}
                    {PRICE_CHECKED_ON}. The cost engine uses no LLM.
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {PROVIDER_IDS.map((id) => (
                      <li key={id}>
                        <a
                          className="pill border-bone/20 text-bone/70 transition hover:border-signal-2 hover:text-signal-2"
                          href={PROVIDERS[id].pricingUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                        >
                          {PROVIDERS[id].name} ↗
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-12 flex flex-wrap items-center justify-between gap-5 border-t border-bone/10 pt-8">
                <p className="display text-2xl text-bone sm:text-3xl">
                  Ready to see your <em className="font-normal text-signal-2 italic">real</em> number?
                </p>
                <a href="#builder" className="btn-primary">
                  Audit my workload <span aria-hidden="true">→</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="on-dark border-t border-bone/10 bg-ink text-bone/50">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-7 font-mono text-[10.5px] tracking-[0.06em] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>Meterline · LLM Cost Optimizer · Prices checked {PRICE_CHECKED_ON}. Estimates use published list prices.</p>
          <p>Public reports show models, volumes and savings only. Contact details stay private.</p>
        </div>
      </footer>
    </div>
  );
}
