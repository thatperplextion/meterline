# Dev log

Every commit on `main`, grouped by day, with a note on what each one changed. Times are IST. BUILD_LOG.md has the daily hours and reflections; this file is the technical record.

## 2026-12-21

| Time | Commit | Change |
|---|---|---|
| 15:30 | `20bac6e` | Scaffolded Next.js, TypeScript, Tailwind CSS v4 and Vitest. |
| 15:30 | `7a01435` | Model catalog: six providers, flagship, mid and smallest model each, list and cache prices with official pricing URLs, and quality tiers per task type backed by benchmark links. |
| 15:30 | `9294855` | Cost engine. Levers run in a fixed order (downgrade, caching, batch, routing, then the 20% committed-capacity discount), each on the cost the previous one left, so lever savings always add up to current minus optimised. |
| 15:30 | `a83bcb6` | Plain-English intake: prompt, JSON output validated with a schema in code, inferred fields marked, fallback to the manual form, and a daily LLM spend cap that reserves the worst-case cost before each call. |
| 15:30 | `e54f990` | Report storage (Supabase over REST with a local file fallback), lead capture, Resend email and per-IP rate limiting. |
| 15:30 | `e266fbd` | Workload builder with state saved across reloads, report page, lead form and the dynamic OG image for shared reports. |
| 15:30 | `1901f2a` | README, ARCHITECTURE, PRICING_SOURCES, MODEL_TIERS and PROMPTS. |
| 15:30 | `c2eb938` | GitHub Actions: lint, type-check, tests and build on every push to `main`. |
| 16:27 | `2a42cde` | Restyled the site with an editorial paper-and-ink design. |
| 22:42 | `34d0ab1` | Submission documents and live deployment evidence. |

The first eight commits share one timestamp because they were committed together at the end of a working session.

## 2026-12-22

| Time | Commit | Change |
|---|---|---|
| 13:44 | `6ef9758` | Recorded the live checks: a production report saved to Supabase, a lead stored, and the report email delivered by Resend. |

Infrastructure work that day (no code changes): created the Supabase project and applied `supabase/schema.sql`, created a sending-only Resend key, set the production environment variables on Vercel, and revoked a leftover Vercel automation-bypass secret.

## 2026-12-23

| Time | Commit | Change |
|---|---|---|
| 13:17 | `f777005` | Fixed the Mistral Small API id (`mistral-small-2603`) after the API rejected the old one. |
| 13:24 | `6612fed` | Recorded that GitHub Models returned a plain-text `OK` instead of completions (the service was retired on 2026-07-30). |
| 13:38 | `4d815bf` | Intake moved to OpenRouter's free `nvidia/nemotron-3.5-super-vl:free`. Reasoning is turned off for OpenRouter only, which brought latency from over 15 seconds to under 5. Added a test. |
| 17:35 | `d28d94c` | The form now blocks calculation when requests or token fields are empty. Before, an empty field became 0 and the server clamped it to 1. |
| 18:41 | `2d472e6` | Build log entries for days 1 to 3. |

## 2026-12-24 and 2026-12-25

No commits.

## 2026-12-26

| Time | Commit | Change |
|---|---|---|
| 12:22 | `1f5b6a0` | Build log entry for the final pre-submission checks: 39 tests passing, CI green, live site and production intake working. |
| | (this commit) | Rewrote GTM, UNIT_ECONOMICS, METRICS and LANDING_COPY, corrected stale facts in PROMPTS, TESTS and README, and added this file. |
