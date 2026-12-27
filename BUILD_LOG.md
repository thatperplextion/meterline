# Build log

## Day 1 — 2026-12-21
**Hours worked:** 3
**Shipped today:** Scaffolded Next.js, TypeScript, Tailwind and Vitest. Added the model catalog with official prices and benchmark-backed quality tiers for six providers, the deterministic cost engine (downgrade, caching, batch and routing applied in a fixed order so savings are never double-counted), plain-English intake with schema validation and a daily LLM spend cap, report storage, lead capture, transactional email and per-IP rate limiting, then the workload builder, report page, lead form and dynamic OG image. Wrote README, ARCHITECTURE, PRICING_SOURCES, MODEL_TIERS and PROMPTS, added the CI workflow (lint, type-check, tests, build), restyled the site with an editorial paper-and-ink design, added the submission documents and made the first Vercel deployment.
**Learned:** Pricing levers interact. Caching has to be priced on the replacement model, not the current one, and some providers (Groq) do not let batch and caching discounts stack, so applying levers in a fixed order is the only way to keep the total honest.
**Stuck on:** Integrations: with no Supabase, Resend or LLM keys yet, the deployed app ran on the local-file fallbacks, which are not durable on serverless.
**Tomorrow:** Connect a real backend and email provider and verify them live.

## Day 2 — 2026-12-22
**Hours worked:** 3
**Shipped today:** Created a dedicated Supabase project and applied `supabase/schema.sql` (reports, leads, llm_spend, RLS on with no policies so only the server key can read or write). Created a sending-only Resend key for a verified domain. Set production environment variables on Vercel and redeployed. Verified live: production wrote a report to Supabase, a lead was stored, and Resend delivered the report email. Revoked a leftover Vercel automation-bypass secret. Updated README and LANDING_COPY to record the live checks.
**Learned:** Supabase's new `sb_secret_` keys work with the existing PostgREST calls, so no code change was needed. Vercel's CLI requires explicit human approval to remove a production environment variable, while `vercel env update` changes a value in place.
**Stuck on:** The Groq console login failed, so the LLM intake could not be tested live.
**Tomorrow:** Get a working LLM key and test the intake end to end in production.

## Day 3 — 2026-12-23
**Hours worked:** 3
**Shipped today:** Got the AI intake working in production on OpenRouter's free `nvidia/nemotron-3.5-super-vl:free`, sending `reasoning: { enabled: false }` only to OpenRouter (with a test) because the model's reasoning pass exceeded the 15-second timeout. Corrected the Mistral Small model id in the catalog to `mistral-small-2603` after the API rejected the old id. Fixed a validation bug: an empty "Requests / month" field parsed as 0 and the server clamped it to 1, so the form now blocks calculation until requests and token fields are filled.
**Learned:** A 200 status is not proof that an API works: GitHub Models returned 200 with a plain-text `OK` body because the service was retired on 2026-07-30. Now I check for an actual JSON completion before saving a key. Turning off reasoning cut intake latency from over 15 seconds to under 5.
**Stuck on:** Finding a free LLM provider. Gemini returned 403 "free tier is not available for this project" for every model, Mistral returned 402 "You need a subscription", GitHub Models was retired, and most free OpenRouter models returned 429.
**Tomorrow:** Review every submission document against the brief.

## Day 4 — 2026-12-24
**Hours worked:** 0
**Shipped today:** Nothing. Day off, no work on the project.
**Learned:** -
**Stuck on:** -
**Tomorrow:** Day off for Christmas.

## Day 5 — 2026-12-25
**Hours worked:** 0
**Shipped today:** Nothing. Day off for Christmas.
**Learned:** -
**Stuck on:** -
**Tomorrow:** Final review of the submission documents.

## Day 6 — 2026-12-26
**Hours worked:** 3
**Shipped today:** Final pre-submission checks against the brief: all 39 tests pass, CI is green on `main`, the live site returns 200, and production intake turned "Nightly job tags 200k support tickets a month on Claude Sonnet 5.5" into a validated line (`claude-sonnet-5.5`, 200,000 requests). Rewrote GTM (added where target users spend time online and a channel only Meterline has), UNIT_ECONOMICS (acquisition cost per channel, break-even conversion rate), METRICS and LANDING_COPY in plain language; corrected stale facts in PROMPTS, TESTS and README; added DEVLOG.md with every commit by day.
**Learned:** Re-reading the brief line by line against each document caught gaps that skimming missed: GTM had no section on where target users spend time online, and three docs still described the intake as untested.
**Stuck on:** Nothing blocking.
**Tomorrow:** Submit.

## Day 7 — 2026-12-27
**Hours worked:** 3
**Shipped today:** Re-ran the final checks on the deployed app: 39 tests pass, the site and the AI intake return 200, and mobile Lighthouse scores Performance 96, Accessibility 96, Best Practices 96. Tested every feature end to end on production and found that high-savings reports surfaced Meterline but never offered a call, so they now show "Book a call with Meterline". Made the 2.5-minute demo video: a Playwright script captures each step of the live site (intake, review, reload, fallback, report, high and low savings, lead capture, public link, OG image, CI) and Remotion turns the screenshots into a captioned 1080p walkthrough.
**Learned:** Testing every feature against the brief on production, not locally, is what caught the missing call offer. A feature can look done in code and still be missing on the live page.
**Stuck on:** The free intake model stopped answering partway through the video capture (rate-limited), so the capture script now retries the extraction like a user would.
**Tomorrow:** Submit.
