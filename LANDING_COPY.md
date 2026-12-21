# Landing copy

## Hero

**Headline:** Find the savings hiding in your LLM bill.

**Subheadline:** Audit model choice, caching, batch, and routing against published prices. See the assumptions before you act.

**Primary CTA:** Audit my workload

## Social proof

> **Mock example, not a customer result:** A two-line support and ticket-tagging workload shows how model choice, caching, and batch eligibility change the estimate.

Do not present this as a testimonial or measured customer saving. Replace it only with a real, consented case study and reproducible inputs.

## FAQ

### Is my data stored?

Workload drafts stay in your browser until you submit them for a report. A submitted report is stored so its unique link can be opened. Contact details are collected only if you choose to email a report or request price alerts, and are not included in the public report. In the current deployment, persistent Supabase storage is not configured; serverless local-file fallback is not durable. Configure and verify Supabase before claiming production persistence.

### How accurate is this?

The arithmetic is deterministic and uses the dated prices and sources listed in the report. Model quality tiers, inferred token counts, routing shares, and the assumed 20% committed-capacity discount are estimates. Check the linked provider prices and test a recommended model on your own workload before changing production traffic.

### Does this call an AI model?

Only optional plain-English workload extraction uses an LLM. Cost calculations and model comparisons are deterministic. AI intake remains disabled until a server-side provider key is configured; the manual form still works.

### Do I have to enter my email?

No. You can see the cost report before choosing whether to submit an email address. Email is only used for the report link or, on low-savings workloads, an optional price-change alert.

### Are the savings guaranteed?

No. The report estimates list-price savings under the inputs and assumptions shown. Provider contracts, actual cache hit rates, quality requirements, and implementation costs can change the result. Meterline's committed-capacity discount is an assignment assumption, not a live offer.