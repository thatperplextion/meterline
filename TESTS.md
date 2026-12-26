# Tests

Run everything (39 tests, 6 files, no network, no keys needed):

```bash
npm test           # vitest run
npm run test:watch # watch mode
```

Or run one file: `npx vitest run src/lib/engine.test.ts`.

All tests use the local fallback store in a temporary directory, mock `fetch` where an LLM is involved, and never call paid services.

## `src/lib/engine.test.ts` — cost engine (16 tests)

Pure, deterministic maths. No network, no LLM.

| Group | What it proves |
| --- | --- |
| Current cost | Current monthly cost equals `requests × (input tokens × input price + output tokens × output price) / 1M` for GPT-6.3 Astra (1,000 requests → $36.00), and the frontier downgrade is the cheapest frontier model (Gemini 4 Neon, $13.50). |
| Long context | Claude Haiku 5.5 uses $0.10/$0.50 up to 100K input tokens and $0.50/$2.50 above it. |
| **No double counting** | With caching on 60% of a prefix and 50% batch-eligible requests on GPT-6.2 Sol: caching saves $398.40, batch saves $225.40 (50% off the **post-cache** share, not $325 off pre-cache cost), and caching + batch equals current − optimised. |
| **No double counting (invariant)** | For all 3 quality requirements × 4 batch shares (0, 25%, 50%, 100%): lever savings sum exactly to current − optimised, the optimised cost is positive and never above current, and no lever takes more than what the previous levers left. |
| Committed capacity | The 20% Meterline discount is 20% of the **optimised** spend ($2.70 on $13.50, not $7.20 on $36), giving $10.80/mo and $25,200/yr total saving. Annual figures are 12× monthly. |
| Caching | Caching is priced on the replacement model: Sonnet 5.5 → DeepSeek Flash uses DeepSeek's $0.006 cache read (saving $58.92, not $332 at Sonnet prices). A model with no published cache price (Mistral Small 4) gets no caching saving. Prefixes under 1,024 tokens are not cacheable. Groq's gpt-oss-120b follows "batch does not stack with caching". |
| Batch | Batch savings scale with the eligible share (25% → $162.50, 50% → $325 on GPT-6.2 Sol) and are zero when no requests can wait. DeepSeek has no batch discount and the line note says so. |
| Downgrade & tiers | Same line, three requirements: "must stay frontier" → Gemini 4 Neon (frontier, no routing); "good enough is fine" → DeepSeek V4.1 Flash (mid); "cheapest that works" → GPT-6 Luna (budget, no routing). |
| Routing | For "good enough is fine", 35% of chat requests go to GPT-6 Luna, 65% stay on DeepSeek Flash; routing saving is exactly `0.35 × (mid cost − small cost)`; the reason and change text mention the split. |
| Honest zero | An already-cheapest setup (Ministral 3 8B, "cheapest that works", no cache/batch) keeps the model, shows $0 savings on every lever, `efficient: true`, tier `low`, and the "did not invent" message. |
| Lead tiers | A $50-ish/yr workload is `low` tier but not `efficient`; a full astra line (5,200 → $83.16/mo after levers) is `high` tier and the lever numbers are checked by hand. |
| Top options | Exactly three options per line, sorted by cost, each with tier, trade-off, evidence and an `https` source link; "good enough" options never include budget models. |

## `src/lib/catalog.test.ts` — catalog integrity (3 tests)

- At least six providers (OpenAI, Anthropic, Google, Mistral, DeepSeek, Groq), each covering flagship, mid and smallest slots, each with an official pricing URL.
- Every model has positive prices, a cache price below its input price (and a write price when a cache price exists), `pricedOn` equal to `PRICE_CHECKED_ON`, and a pricing URL that matches its provider.
- Every tier placement in all 6 task types references a real model, appears once per task type, carries evidence and an `https` source link, and each (task, requirement) pair has at least three eligible options.

## `src/lib/intake/validate.test.ts` — LLM output validation (5 tests)

- A valid LLM response becomes normalised workload lines with ids, provider from the catalog, and inferred-field marks.
- Markdown-fenced JSON is parsed; model ids are matched case-insensitively and by API id.
- Out-of-range values are clamped (share > 1, negative share, requests = 0, tokens above 2M), non-integers are rounded, and clamped fields are added to `inferredFields`.
- Invalid data is rejected: unknown model (`gpt-4-class`), provider/model mismatch, bad task type, bad quality requirement, missing numeric field, numeric field sent as a string.
- Non-JSON text, zero lines, more than six lines are rejected; unexpected extra keys from the model are dropped.

## `src/lib/intake/run.test.ts` — intake call, fallback and cap (8 tests)

Mocked LLM responses and an in-memory spend ledger:

- Valid response → lines returned; the worst-case cost is reserved before the call and settled down to actual usage.
- Invalid data (unknown model) → `invalid_output` fallback message, budget settled back.
- Non-JSON content → `invalid_output`; HTTP 500 → `llm_error` with the status.
- Timeout (`TimeoutError`) → `llm_timeout`, model called once.
- No API key → `ai_disabled`, no fetch and no ledger reservation.
- Cap: when the remaining daily budget is less than one worst-case call → `daily_cap_reached`, no fetch, nothing added to spend.
- `reasoning: { enabled: false }` is sent only when the base URL is OpenRouter, never to other providers.
- Worst-case cost of a 2,000-character request is under $0.01.

## `src/lib/abuse.test.ts` — rate limit, spend cap, public report privacy (4 tests)

- Fixed-window limiter allows the limit per key, blocks with `retryAfterSec`, isolates other keys, and resets after the window. Client IP is read from `x-forwarded-for` / `x-real-ip`.
- Local spend ledger allows 21 × $0.23 against a $5 cap, refuses the 22nd, frees budget when settled down, and starts fresh the next UTC day.
- A saved report is retrievable by id; contact details saved as a lead are **not** in the public report payload; malformed or path-like ids return null.

## `src/lib/workload.test.ts` — workload input validation (3 tests)

- Valid lines are accepted, numbers rounded/clamped, names trimmed.
- Empty workloads, non-object bodies, missing fields and numeric strings are rejected.
- Unknown models, bad task types and bad quality requirements are rejected; the provider is always taken from the catalog, not from the client.

## Manual smoke checks done during the build

With `npm run dev` and a local mock LLM (`LLM_BASE_URL`):

- `POST /api/reports` → report id; `/r/<id>` → 200 with OG and Twitter tags; `/r/<id>/opengraph-image` and `/twitter-image` → 1200×630 PNG.
- Lead submitted with email/company → saved, appears in `.data/outbox.log`, and does not appear in the public page HTML.
- `POST /api/intake`: valid extraction → 200 with inferred fields; short text → 400; 9th request from one IP → 429 `rate_limited`; cap set to $0.0001 → 429 `daily_cap_reached`; no key → 503 `ai_disabled`.
