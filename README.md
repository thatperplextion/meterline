# Meterline: LLM Cost Optimizer

Meterline is a free tool for engineers and engineering managers whose LLM API bill has started to matter. You describe your workload, in a form or in plain English, and get a report showing what you spend today, which cheaper models meet your quality bar, and how much caching, batch pricing and routing would save on top. Every number comes from published prices and deterministic code, and each report has a public link you can send to whoever owns the bill.

- **Live app:** [meterline-amber.vercel.app](https://meterline-amber.vercel.app)
- **Public source repository:** [github.com/thatperplextion/meterline](https://github.com/thatperplextion/meterline)
- **Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Vitest
- **Prices checked:** 2026-12-21 (see [PRICING_SOURCES.md](PRICING_SOURCES.md))

## Screenshots

![Meterline mobile landing page](screenshots/01-mobile-landing.png)

![Workload builder](screenshots/02-workload-builder.png)

![Cost optimization method](screenshots/03-method.png)

**Demo video:** [Watch the 2.5-minute walkthrough on Google Drive](https://drive.google.com/file/d/1uCBV87DMFb9q7Wgw-HKVdQaECqfm7rDn/view?usp=sharing)

## Quick start

```bash
cd meterline
npm install
npm run dev          # http://127.0.0.1:3000
```

That is enough to use everything except plain-English intake and real email delivery:

- Reports, leads, the daily LLM spend ledger and the email outbox are stored in `.data/store.json` and `.data/outbox.log` (no database needed).
- With no `LLM_API_KEY`, the intake box is disabled with a clear message and the manual form works normally.
- To try plain-English intake locally, set `LLM_API_KEY` (and optionally `LLM_BASE_URL`, `LLM_MODEL`).

```bash
npm test             # 38 Vitest tests
npm run lint
npm run typecheck
npm run build
```

Copy `.env.example` to `.env.local` to configure keys. Never commit real keys. To redeploy the connected Vercel project, push to `main` or run `npx vercel --prod` after authenticating with Vercel.

## Environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | for production | `http://localhost:3000` | Public base URL for share links, OG images and emails. |
| `LLM_API_KEY` | no | empty (AI off) | Key for an OpenAI-compatible chat completions endpoint. Only used by `/api/intake`. |
| `LLM_BASE_URL` | no | `https://api.openai.com/v1` | Base URL of the LLM endpoint. |
| `LLM_MODEL` | no | `gpt-6-luna` | Model used for intake extraction. |
| `LLM_INPUT_PRICE_PER_M` | no | `0.10` | USD per 1M input tokens, used only to meter spend against the cap. |
| `LLM_OUTPUT_PRICE_PER_M` | no | `0.50` | USD per 1M output tokens, used only to meter spend against the cap. |
| `LLM_DAILY_CAP_USD` | no | `5` | Hard daily LLM spend cap in USD (UTC day). |
| `SUPABASE_URL` | for production | empty (local file) | Supabase project URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | for production | empty (local file) | Server-only key. Run `supabase/schema.sql` first. |
| `RESEND_API_KEY` | for production | empty (local outbox) | Resend API key for transactional email. |
| `EMAIL_FROM` | no | `Meterline <onboarding@resend.dev>` | Verified sender for Resend. |
| `INTAKE_RATE_LIMIT_PER_10MIN` | no | `8` | Per-IP limit for `/api/intake`. |
| `LEADS_RATE_LIMIT_PER_10MIN` | no | `10` | Per-IP limit for `/api/leads`. |
| `DATA_DIR` | no | `./.data` | Local fallback storage folder. |

## What is in the repo

| Path | What it is |
| --- | --- |
| `src/lib/catalog.ts` | 6 providers, 19 current models, list/cache/batch prices, quality tiers per task type with sources, routing splits. |
| `src/lib/engine.ts` | Deterministic cost engine. No LLM, no randomness, no network. |
| `src/lib/intake/` | Prompt, JSON schema validation, LLM call with fallback. |
| `src/lib/store.ts` | Storage adapter: Supabase REST or local JSON file. Reports and leads are stored separately. |
| `src/lib/{ratelimit,spend,email}.ts` | Abuse protection, daily LLM spend cap, transactional email. |
| `src/app/` | Landing page with builder, `/r/[id]` report page, dynamic OG/Twitter image, API routes. |
| `supabase/schema.sql` | Tables for reports, leads and LLM spend. |
| `.github/workflows/ci.yml` | Lint, type-check, test and build on push to `main`. |
| `ARCHITECTURE.md` | Diagram, data flow, stack choice, cost and latency bounds, scale plan. |
| `TESTS.md` | Every test file and what it covers. |
| `PRICING_SOURCES.md` | Every price with official URL and date checked. |
| `MODEL_TIERS.md` | Quality tiers per task type with evidence and judgment calls. |
| `PROMPTS.md` | Full intake prompt, output schema, why, and what did not work. |

## Deployment and live checks

The production deployment is [https://meterline-amber.vercel.app](https://meterline-amber.vercel.app), hosted on Vercel and connected to this GitHub repository. Build command: `npm run build`.

For a production setup, create a Supabase project and run `supabase/schema.sql`, then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel. Set `NEXT_PUBLIC_APP_URL` to `https://meterline-amber.vercel.app`. To enable AI intake, configure `LLM_API_KEY`, `LLM_MODEL`, and the matching `LLM_INPUT_PRICE_PER_M` / `LLM_OUTPUT_PRICE_PER_M` values; set a provider-side hard spend limit too. To enable transactional email, verify a sender domain in Resend and configure `RESEND_API_KEY` and `EMAIL_FROM`. Keep all secrets in the host, never in the repository.

Without those keys, reports and leads go to the local file fallback, email goes to a local outbox, and AI intake is off. The local file is not durable on a serverless host, so production needs Supabase.

What was checked live: on 2026-12-22 production `/api/reports` wrote a report to Supabase, and `/api/leads` stored a lead and Resend delivered the report email from `reports@ratemarq.com`. Since 2026-12-23 the intake runs on OpenRouter's free `nvidia/nemotron-3.5-super-vl:free` with reasoning turned off, because the reasoning pass ran past the 15-second timeout. Free OpenRouter models are rate-limited, and when the provider fails the app falls back to the manual form.

Mobile Lighthouse on the deployed URL, re-run on 2026-12-27: Performance **96**, Accessibility **96**, Best Practices **96** (brief targets: 85 / 90 / 90). Latest GitHub Actions CI run passed on `main`.

## Decisions (5 trade-offs)

1. **Next.js App Router with server routes instead of a separate backend.** One codebase and one deploy; the cost engine runs on the server for reports and is shared with tests. Trade-off: API routes are thin and the rate limiter is in-process memory, which is only accurate per server instance (documented in ARCHITECTURE.md).
2. **Supabase over REST with a local JSON file fallback, not an ORM.** No database client library ships in the bundle, and the app runs with zero setup. Trade-off: the daily LLM spend reservation is a read-then-write over PostgREST and is not a database transaction; at scale it moves into a Postgres function.
3. **Tier placements are curated data with cited benchmarks, not a live leaderboard scraper.** Prices and quality tiers are reviewable in code and reproducible in tests. Trade-off: they need a manual refresh when models or prices change (the catalog carries a single `PRICE_CHECKED_ON` date).
4. **The LLM only extracts structure; it never touches cost maths.** Every number in the report comes from deterministic code and published prices. Trade-off: the intake model can still make bad guesses about traffic or tokens, so extracted fields are shown as editable and inferred values are marked before anything is priced.
5. **Levers are applied in a fixed order and each one acts only on what the previous left.** This makes "no double-counting" a testable invariant (lever savings always sum to current minus optimised). Trade-off: results are conservative. For example, batch is computed on post-cache cost and Groq's non-stacking rule is respected, so shown savings are lower than a naive calculator's.

## Business and reflection notes

- [GTM.md](GTM.md) and [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) are planning hypotheses, not validated results.
- [METRICS.md](METRICS.md) is a measurement plan; the events it lists are not instrumented yet.
- [LANDING_COPY.md](LANDING_COPY.md) has the site copy; its social proof block is mocked and labelled as such.
- [BUILD_LOG.md](BUILD_LOG.md) has one entry per day; [DEVLOG.md](DEVLOG.md) lists every commit by day.
- [RETRO.md](RETRO.md) and [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) hold the reflection and the user interviews.
