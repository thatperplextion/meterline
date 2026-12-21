# Architecture

## Diagram

```mermaid
flowchart LR
  subgraph Browser
    U[Visitor] --> B[Landing page + WorkloadBuilder<br/>React client component]
    B <--> LS[(localStorage<br/>form draft)]
    B --> R[/r/[id] report page<br/>SSR/]
    B --> LF[LeadForm]
  end

  subgraph Next.js server
    B -- "POST /api/intake {text}" --> I[Intake route<br/>rate limit → length → cap]
    I --> CAP[Spend ledger<br/>reserve worst case, settle actual]
    I --> LLM[(LLM provider<br/>OpenAI-compatible)]
    I --> V[zod schema + catalog validation]
    V -- invalid / error / timeout / cap --> FB[Structured error → UI falls back<br/>to manual form]
    V -- valid lines --> B

    B -- "POST /api/reports {lines}" --> REP[Reports route<br/>validate workload]
    REP --> ENG[Deterministic cost engine]
    ENG --> ST[(Store<br/>Supabase or .data/store.json)]
    ST --> R

    LF -- "POST /api/leads" --> LR[Leads route<br/>rate limit → validate]
    LR --> ST
    LR --> MAIL[Email<br/>Resend or .data/outbox.log]

    R --> OG[opengraph-image / twitter-image<br/>next/og ImageResponse]
    OG --> ST
  end
```

## Data flow: plain-English input to report

1. **Describe.** The visitor types a description (max 2,000 characters) and presses *Extract workload lines*.
2. **Intake (optional, the only LLM call).** `POST /api/intake`:
   - Per-IP rate limit (default 8 requests / 10 minutes).
   - Length check (10–2,000 characters).
   - If `LLM_API_KEY` is empty → `503 ai_disabled`. The UI shows a clear message and the manual form below stays usable.
   - The daily spend cap reserves the **worst-case** cost of the call (input tokens over-estimated at 2 chars/token, full 1,200 output tokens). If the reservation would pass the cap → `429 daily_cap_reached`, no call is made.
   - Calls an OpenAI-compatible `chat/completions` endpoint with `temperature: 0`, `max_tokens: 1200`, `response_format: json_object`, 15 s timeout.
   - Parses the JSON, validates it with zod (`src/lib/intake/validate.ts`) and against the catalog (model must exist, provider must match the model, enums must be valid, numbers must be numbers). Out-of-range numbers are clamped and marked inferred. Unknown models are a hard error.
   - Settles actual token usage against the reservation (never more than the reservation).
   - On any failure (disabled, cap, HTTP error, timeout, non-JSON, invalid schema) the client shows the reason and falls back to the manual form. No partial data is applied.
3. **Review.** Extracted lines replace the form lines, with every guessed field marked **Inferred**. Editing a field clears its mark. Nothing is priced yet. The draft is saved to `localStorage` on each change and restored on reload.
4. **Calculate.** `POST /api/reports` validates the workload (catalog model, enums, numeric ranges; at most 8 lines) and runs the **deterministic engine** (`src/lib/engine.ts`):
   1. **Downgrade** — among models whose quality tier for the line's task type meets the requirement, pick the cheapest by list-price cost; switch only if it is cheaper than today's model.
   2. **Caching** — apply the selected model's cache-read and cache-write prices to the repeated-prefix share (10% of cached tokens pay the write price; prefix must be at least the model's minimum cacheable length; no published cache price → no saving).
   3. **Batch** — discount only the share of requests that can wait, on the post-cache cost. Groq's "batch does not stack with caching" rule is modelled explicitly; DeepSeek has no batch discount.
   4. **Routing** — only when the requirement is "good enough is fine", the recommended model is mid-tier and a budget model is cheaper: a fixed, stated share of easy requests (10–40% by task type) goes to the cheapest budget model, the rest stays. The saving applies only to the routed share of the post-lever cost.
   5. **Committed capacity** — Meterline flat 20% off list price on the optimised spend, applied last.
   - Invariant: `downgrade + caching + batch + routing = current − optimised` (tested for every requirement and batch share).
5. **Store.** The report (workload + result) is saved under a random 12-character id. Leads are stored in a separate table, never inside the public report payload. The response returns `/r/<id>`.
6. **Report.** `/r/<id>` renders the saved report on the server. `generateMetadata` adds Open Graph and Twitter card tags. `opengraph-image.tsx` and `twitter-image.tsx` render a 1200×630 PNG from the report's savings figure with `next/og`.
7. **Lead.** `POST /api/leads` rate-limits, validates the email, saves the lead, and sends the report link by Resend (or appends it to `.data/outbox.log` when no key is set). Low-savings reports submit `kind: "alerts"` instead ("tell me when prices drop for my stack").

## Stack choice

| Choice | Why |
| --- | --- |
| **Next.js 16 (App Router) + React 19 + TypeScript** | One project for the landing page, server routes, SSR report page and dynamic OG image. Server routes keep the LLM key off the client. TypeScript lets the same engine types drive API validation, tests and UI. |
| **Tailwind CSS v4** | Fast, consistent styling with no component library weight. No prebuilt dashboard template. Report page HTML is small and mostly server-rendered for good mobile Lighthouse scores. |
| **Custom SVG-free CSS bar chart** | A four-bar chart does not justify a charting library; this keeps the client bundle small and the chart accessible (`role="img"` with a text summary and visible values). |
| **zod** | One schema for LLM output validation; small dependency, server-only. |
| **Vitest** | Fast unit tests for the engine, validation, rate limiting, spend cap and store. |
| **Supabase (Postgres) over REST** | Free tier, real Postgres, no client library; service-role key is used only on the server and RLS is on with no policies. Local JSON file fallback keeps the app runnable with zero setup. |
| **Resend** | Simple transactional email API with a free tier and a one-file local fallback. |

## How LLM cost and latency are bounded

| Risk | Control | Where |
| --- | --- | --- |
| One visitor spending a lot | Per-IP fixed-window rate limit, default 8 intake calls / 10 min | `src/lib/ratelimit.ts`, `src/app/api/intake/route.ts` |
| Large prompts | Input capped at 2,000 characters (server and textarea `maxLength`) | `src/lib/intake/run.ts`, route |
| Long or runaway output | `max_tokens: 1200`, `temperature: 0`, JSON object response format | `src/lib/intake/run.ts` |
| Total daily spend | Hard cap `LLM_DAILY_CAP_USD` (default **$5**). The worst-case cost of the call is reserved before the call; if `spent + worst_case > cap`, no call is made. Actual usage is then settled, never above the reservation. | `src/lib/spend.ts`, `store.reserveLlmSpend` |
| Slow model | 15 s abort timeout; fallback message | `src/lib/intake/run.ts` |
| Provider-side overspend | Set a hard monthly/daily limit on the LLM key/provider account as a second layer | operations |
| Bad model output | Schema + catalog validation; fallback to manual form | `src/lib/intake/validate.ts` |
| Lead form spam | Per-IP limit, default 10 / 10 min; email format and length checks | `src/app/api/leads/route.ts` |

A default-price worst-case call costs about **$0.0009** (≈2,600 input tokens at $0.10/1M + 1,200 output tokens at $0.50/1M), so the $5 cap allows thousands of calls per day and the rate limit protects the key long before the cap matters. **What happens when the cap is hit:** `/api/intake` returns HTTP 429 `{ code: "daily_cap_reached" }` without calling the model; the UI shows "The daily AI budget for this tool is used up, so plain-English intake is paused until tomorrow (UTC). The manual form below works as normal." The budget resets at 00:00 UTC (new day key). The manual form, cost engine, reports and leads never use the LLM and keep working.

Known MVP limits: the rate limiter is in-process memory (per server instance), and the Supabase spend reservation is a read-then-write, not a single transaction. Both are acceptable for a single-instance MVP; at scale see below.

## What changes at 10,000 reports/day

10,000 reports/day is roughly 7 reports a minute on average, with bursts. The compute is trivial (the engine is microseconds per line, reports are a few KB). The pressure points and changes:

1. **Report storage.** Supabase Postgres handles the rows; add an index on `reports.created_at` for cleanup/analytics and a retention job (public reports contain no PII, but they accumulate). Use the pooled connection string if moving off REST.
2. **Rate limiting and the LLM spend cap.** Move both into shared atomic storage: Upstash Redis (sliding window + `INCRBYFLOAT` with TTL for spend) or one Postgres function that checks and increments `llm_spend` in a single statement. The in-process limiter would otherwise allow `limit × instances`.
3. **Public report reads and OG images.** Set `Cache-Control: public, s-maxage=…, stale-while-revalidate` on `/r/[id]` and the OG image routes (reports are immutable after creation except for the lead form, which is separate), so CDN serves most reads. OG images are deterministic and can be cached for a long time.
4. **Email.** Send through Resend's API asynchronously; add a queue/retry table so a provider hiccup does not slow the lead response. Add double opt-in or a CAPTCHA/Turnstile check on the lead form if spam appears (10k reports/day implies scraping attempts).
5. **LLM intake.** Keep the per-IP limit; add a global concurrency limit and a circuit breaker on the provider. Put the spend ledger in Redis so the $5 cap is exact across instances. If intake traffic grows, route it through the same model-routing gateway Meterline sells, and cache identical descriptions.
6. **Observability.** Structured logs for intake failure codes, cap hits, lead conversion and report tier mix; alert on daily spend approaching the cap and on intake error rate.
7. **Cost of running the tool.** Reports are static after creation; steps 2–5 are about protection and delivery, not compute.
