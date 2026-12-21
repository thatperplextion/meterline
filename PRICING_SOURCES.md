# Pricing sources

All prices are **USD per 1M tokens**, published list prices, checked **2026-12-21** and stored in `src/lib/catalog.ts` (`PRICE_CHECKED_ON`). The engine uses standard, pre-paid list prices only (no negotiated, regional or promo credits). Where a provider has time-of-day pricing (DeepSeek), the higher peak price is used, so estimates are conservative.

For each model: standard input / output price, cache write and cache read price, batch discount.

## OpenAI

Official page: <https://developers.openai.com/api/docs/pricing>

- GPT-6.3 Astra (`gpt-6.3-astra`): input $8.00 / output $40.00 per 1M tokens - https://developers.openai.com/api/docs/pricing - checked 2026-12-21
  - Cache write (30m TTL): $10.00 per 1M tokens (12h: $20.00). Cache read: $0.40 per 1M tokens. Cache read is 5% of input price.
  - Batch: $4.00 input / $20.00 output (50% off; batch cached input $0.20).
  - Long context (prompts over 272K tokens): $16.00 input / $60.00 output, cache read $0.80, 30m write $20.00.
- GPT-6.2 Sol (`gpt-6.2-sol`): input $2.00 / output $10.00 per 1M tokens - https://developers.openai.com/api/docs/pricing - checked 2026-12-21
  - Cache write (30m): $2.50. Cache read: $0.10. Batch: $1.00 / $5.00. Long context (>272K): $4.00 / $15.00, cache read $0.20, write $5.00.
- GPT-6.1 Terra (`gpt-6.1-terra`): input $1.00 / output $5.00 per 1M tokens - https://developers.openai.com/api/docs/pricing - checked 2026-12-21
  - Cache write (30m): $1.25. Cache read: $0.05. Batch: $0.50 / $2.50. Long context (>272K): $2.00 / $7.50, cache read $0.10, write $2.50.
- GPT-6 Luna (`gpt-6-luna`): input $0.10 / output $0.50 per 1M tokens - https://developers.openai.com/api/docs/pricing - checked 2026-12-21
  - Cache write (30m): $0.125. Cache read: $0.01. Batch: $0.05 / $0.25. Long context (>272K): $0.20 / $0.75, cache read $0.02, write $0.25.

Notes: minimum cacheable prefix is 1,024 tokens. OpenAI's Batch API halves prices; the engine applies the batch factor to the post-cache cost because batch cached input is also 50% off.

## Anthropic

Official page: <https://platform.claude.com/docs/en/about-claude/pricing>

- Claude Fable 5.2 (`claude-fable-5.2`): input $8.00 / output $40.00 per 1M tokens - https://platform.claude.com/docs/en/about-claude/pricing - checked 2026-12-21
  - Cache write (5m): $10.00 (1.25×). Cache write (1h): $16.00. Cache read: $0.20 (0.025×). Batch: $4.00 / $20.00 (50% off).
- Claude Opus 5.5 (`claude-opus-5.5`): input $4.00 / output $20.00 per 1M tokens - https://platform.claude.com/docs/en/about-claude/pricing - checked 2026-12-21
  - Cache write (5m): $5.00. Cache write (1h): $8.00. Cache read: $0.20 (0.05×). Batch: $2.00 / $10.00.
- Claude Sonnet 5.5 (`claude-sonnet-5.5`): input $2.00 / output $10.00 per 1M tokens - https://platform.claude.com/docs/en/about-claude/pricing - checked 2026-12-21
  - Cache write (5m): $2.50. Cache write (1h): $4.00. Cache read: $0.10 (0.05×). Batch: $1.00 / $5.00.
- Claude Haiku 5.5 (`claude-haiku-5.5`, prompts up to 100,000 tokens): input $0.10 / output $0.50 per 1M tokens - https://platform.claude.com/docs/en/about-claude/pricing - checked 2026-12-21
  - Cache write (5m): $0.125. Cache write (1h): $0.20. Cache read: $0.01 (0.1×). Batch: $0.05 / $0.25.
  - Prompts over 100,000 tokens: input $0.50 / output $2.50, cache write (5m) $0.625, cache read $0.05, batch $0.25 / $1.25.

Notes: 5-minute cache write is 1.25× base input for every model. The engine adds the cache write cost for 10% of cached tokens (one write per ten requests) and cache read for the rest.

## Google (Gemini Developer API)

Official page: <https://aistudio.google.com/docs/pricing>

- Gemini 4 Carbon (`gemini-4-carbon`): input $4.00 / output $20.00 per 1M tokens - https://aistudio.google.com/docs/pricing - checked 2026-12-21
  - Cache read (implicit caching only): $0.20. Cache write: $0 (implicit). Batch: $2.00 / $10.00 (50% off).
- Gemini 4 Neon (`gemini-4-neon`): input $3.00 / output $15.00 per 1M tokens - https://aistudio.google.com/docs/pricing - checked 2026-12-21
  - Cache read: $0.15. Cache write: $0. Batch: $1.50 / $7.50.
- Gemini 4 Hydrogen (`gemini-4-hydrogen`): input $1.50 / output $7.50 per 1M tokens - https://aistudio.google.com/docs/pricing - checked 2026-12-21
  - Cache read: $0.075. Cache write: $0. Batch: $0.75 / $3.75.
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`): input $0.30 / output $2.50 per 1M tokens - https://aistudio.google.com/docs/pricing - checked 2026-12-21
  - Cache read: $0.03. Cache write: $0. Batch: $0.15 / $1.25.

Notes: Gemini 4 models use implicit caching only (no write fee). Google's page notes that cache writes at 1.25× input start on 2027-01-12 for Gemini 4; this is not yet in effect on the checked date. Explicit cache storage ($ per 1M tokens per hour) is not counted because the models used here rely on implicit caching. Gemini 4 Argon is deprecated (routed to Carbon and billed at Carbon rates) and is not in the catalog.

## Mistral AI

Official page: <https://docs.mistral.ai/inference/pricing>

- Mistral Large 4 (`mistral-large-4-0`): input $0.70 / output $2.10 per 1M tokens - https://docs.mistral.ai/inference/pricing - checked 2026-12-21
  - Cache read: $0.07. Cache write: no separate fee listed ($0 in the engine). Batch: 50% off Standard ($0.35 / $1.05).
- Mistral Small 4 (`mistral-small-4-0-26-03`): input $0.15 / output $0.60 per 1M tokens - https://docs.mistral.ai/inference/pricing - checked 2026-12-21
  - Cache price: not listed on the official table, so the engine counts no caching saving. Batch: 50% off Standard ($0.075 / $0.30).
- Ministral 3 8B (`ministral-3-8b-25-12`): input $0.15 / output $0.15 per 1M tokens - https://docs.mistral.ai/inference/pricing - checked 2026-12-21
  - Cache price: not listed. Batch: 50% off Standard ($0.075 / $0.075).

Notes: Mistral's pricing page has Standard / Batch / Priority tabs; the engine uses Standard and the 50% batch discount ("Batch processing halves the price"). The EU regional endpoint adds 10% and is not counted. Third-party pages list a $0.015 cached-input price for Small 4 that is not on Mistral's official table, so it is deliberately not used.

## DeepSeek

Official page: <https://api-docs.deepseek.com/quick_start/pricing>

- DeepSeek V4 Pro (`deepseek-v4-pro`, served by DeepSeek-V4-Pro-0813): input $1.32 / output $3.96 per 1M tokens (peak, cache miss) - https://api-docs.deepseek.com/quick_start/pricing - checked 2026-12-21
  - Cache read (cache hit): $0.044 (peak) / $0.022 (off-peak). Cache write: no fee (automatic disk cache). Off-peak input $0.66 / output $1.98. Batch: no batch discount.
- DeepSeek V4.1 Flash (`deepseek-flash`, served by DeepSeek-V4.1-Flash-1214): input $0.30 / output $1.20 per 1M tokens (peak, cache miss) - https://api-docs.deepseek.com/quick_start/pricing - checked 2026-12-21
  - Cache read (cache hit): $0.006 (peak) / $0.003 (off-peak). Cache write: no fee. Off-peak input $0.15 / output $0.60. Batch: no batch discount.

Notes: DeepSeek bills peak prices 01:00–04:00 and 06:00–10:00 UTC, Monday–Friday; all other hours (weekends and Chinese public holidays included) are off-peak at half price. The engine uses peak prices and shows an off-peak note. `deepseek-chat` and `deepseek-reasoner` were retired on 2026-07-24 and are not in the catalog. DeepSeek publishes only two text models, so `deepseek-flash` fills both the mid and smallest slot.

## Groq (open-weight models)

Official pages: <https://console.groq.com/docs/models> (prices), <https://console.groq.com/docs/prompt-caching> (cached input), <https://console.groq.com/docs/batch> (batch)

- GPT-OSS 120B (`openai/gpt-oss-120b`): input $0.33 / output $0.71 per 1M tokens - https://console.groq.com/docs/models - checked 2026-12-21
  - Cache read: 50% off input = $0.165, automatic, no write fee - https://console.groq.com/docs/prompt-caching - checked 2026-12-21
  - Batch: 50% off ($0.165 / $0.355) - https://console.groq.com/docs/batch - checked 2026-12-21. Batch does **not** stack with caching: all batch tokens are billed at the 50% batch rate regardless of cache status.
- GPT-OSS 20B (`openai/gpt-oss-20b`): input $0.17 / output $0.36 per 1M tokens - https://console.groq.com/docs/models - checked 2026-12-21
  - Cache read: 50% off input = $0.085, automatic, no write fee - https://console.groq.com/docs/prompt-caching - checked 2026-12-21
  - Batch: 50% off ($0.085 / $0.18) - https://console.groq.com/docs/batch - checked 2026-12-21. Does not stack with caching.

Notes: Llama 3.1 8B, Llama 3.3 70B and other Llama models on Groq are Enterprise (contact sales) with no published per-token price, so they are not in the catalog. Qwen3.8 27B is a preview model and is not included. Groq's open-weight GPT-OSS models satisfy the open-weight provider requirement.

## What changes soon (watch list)

| Model | Change | Date | Source |
| --- | --- | --- | --- |
| Gemini 3.8 Flash | Not in catalog; price rises from $0.75/$3.75 to $1.50/$7.50 | 2027-01-01 | <https://aistudio.google.com/docs/pricing> |
| Gemini 4 Carbon / Neon / Hydrogen | Implicit cache writes at 1.25× input | 2027-01-12 | <https://aistudio.google.com/docs/pricing> |
| DeepSeek V4.1 Flash / V4 Pro | Off-peak rates are half of peak rates | current | <https://api-docs.deepseek.com/quick_start/pricing> |

## How to refresh prices

1. Open each official page above and compare with `src/lib/catalog.ts`.
2. Update `rates` (and `longContext` where a provider has a threshold), `priceNote`, and `PRICE_CHECKED_ON`.
3. Update this file with the new date (`checked YYYY-MM-DD`).
4. Run `npm test` — `catalog.test.ts` checks price sanity and that every source URL is present.
