import WorkloadBuilder from "@/components/WorkloadBuilder";
import { MODELS, PRICE_CHECKED_ON, PROVIDERS, PROVIDER_IDS } from "@/lib/catalog";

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

export default function Home() {
  const providerCount = PROVIDER_IDS.length;
  const modelCount = MODELS.length;

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <a href="#top" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-end justify-center gap-[3px] rounded-lg bg-mint-400 pb-2" aria-hidden="true">
            <span className="block h-2 w-1 rounded-sm bg-ink-950" />
            <span className="block h-3.5 w-1 rounded-sm bg-ink-950" />
            <span className="block h-1.5 w-1 rounded-sm bg-ink-950" />
            <span className="block h-4.5 w-1 rounded-sm bg-ink-950" />
          </span>
          <span className="text-lg font-bold tracking-tight text-white">Meterline</span>
          <span className="hidden rounded-full border border-ink-600 px-2 py-0.5 text-[11px] font-medium text-mist-300 sm:inline">
            LLM Cost Optimizer
          </span>
        </a>
        <nav aria-label="Page sections" className="flex items-center gap-5 text-sm text-mist-300">
          <a className="transition hover:text-white" href="#builder">
            Cost audit
          </a>
          <a className="transition hover:text-white" href="#how">
            How it works
          </a>
        </nav>
      </header>

      <main id="top">
        <section className="mx-auto max-w-6xl px-4 pt-8 pb-10 sm:px-6 sm:pt-14">
          <p className="eyebrow">Free LLM cost audit · no sign-up to see results</p>
          <h1 className="mt-4 max-w-4xl text-4xl leading-[1.05] font-bold tracking-tight text-white sm:text-6xl">
            Find out what your LLM stack{" "}
            <span className="bg-gradient-to-r from-mint-300 via-mint-400 to-lime-400 bg-clip-text text-transparent">
              really costs
            </span>{" "}
            — and what it should cost.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-mist-300 sm:text-lg">
            Describe your workload in plain English. Get an instant breakdown: what you spend today, cheaper models
            that still meet your quality bar, the pricing levers you are missing, and your monthly and annual
            savings.
          </p>
          <dl className="mt-7 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <div>
              <dt className="text-mist-400">Providers</dt>
              <dd className="text-lg font-semibold text-white">{providerCount}</dd>
            </div>
            <div>
              <dt className="text-mist-400">Current models</dt>
              <dd className="text-lg font-semibold text-white">{modelCount}</dd>
            </div>
            <div>
              <dt className="text-mist-400">Prices checked</dt>
              <dd className="text-lg font-semibold text-white">{PRICE_CHECKED_ON}</dd>
            </div>
            <div>
              <dt className="text-mist-400">Cost maths</dt>
              <dd className="text-lg font-semibold text-white">Deterministic code</dd>
            </div>
          </dl>
        </section>

        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <WorkloadBuilder />
        </div>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-6 px-4 py-16 sm:px-6 sm:py-20">
          <p className="eyebrow">How the savings are built</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Five levers, applied in order, so nothing is counted twice.
          </h2>
          <p className="mt-4 max-w-3xl text-mist-300">
            Each lever acts only on what the previous one left behind. Caching is priced on the model we recommend,
            not the one you leave. Batch applies only to the share that can wait. Routing touches only the easy
            share. The committed discount comes last.
          </p>
          <ol className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((s) => (
              <li key={s.n} className="card flex flex-col p-5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mint-400/15 text-sm font-bold text-mint-300">
                  {s.n}
                </span>
                <h3 className="mt-3 text-base font-semibold text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mist-300">{s.body}</p>
              </li>
            ))}
          </ol>

          <div className="mt-12 grid gap-4 lg:grid-cols-2">
            <div className="card p-6">
              <h3 className="text-base font-semibold text-white">Quality tiers backed by public benchmarks</h3>
              <p className="mt-2 text-sm leading-relaxed text-mist-300">
                Every model sits in a tier (frontier, mid or budget) for each of six task types. Each placement
                links to a public leaderboard, benchmark or provider doc. “Must stay frontier” only compares
                frontier models; “cheapest that works” compares everything.
              </p>
            </div>
            <div className="card p-6">
              <h3 className="text-base font-semibold text-white">Every price traced to an official page</h3>
              <p className="mt-2 text-sm leading-relaxed text-mist-300">
                List prices, cache prices and batch discounts come from provider pricing pages, checked{" "}
                {PRICE_CHECKED_ON}. The cost engine uses no LLM.
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {PROVIDER_IDS.map((id) => (
                  <li key={id}>
                    <a
                      className="pill border-ink-600 bg-ink-800 text-mist-300 transition hover:border-mint-400/50 hover:text-mint-300"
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
        </section>
      </main>

      <footer className="border-t border-ink-800/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-xs text-mist-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Meterline · LLM Cost Optimizer · Prices checked {PRICE_CHECKED_ON}. Estimates use published list prices.</p>
          <p>Public reports show models, volumes and savings only. Contact details stay private.</p>
        </div>
      </footer>
    </div>
  );
}
