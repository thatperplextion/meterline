# Landing copy

## Hero

**Headline:** Find the savings hiding in your LLM bill.

**Subheadline:** Check model choice, caching, batch and routing against published prices, with every assumption on the page.

**Primary CTA:** Audit my workload

## Social proof

> **Mocked, not a customer result:** a two-line workload (a support bot and a nightly ticket-tagging job) showing how model choice, caching and batch eligibility change the estimate.

This block is an illustration. It gets replaced only by a real case study the customer has agreed to, with inputs anyone can reproduce.

## FAQ

### Is my data stored?

Your workload stays in your browser until you ask for a report. The report is then saved so its link works. Your email and company name are only collected if you ask for the report by email or for price alerts, and they never appear on the public report. Reports and contact details live in a private Supabase Postgres database that only the server can read.

### How accurate is this?

The math is deterministic and uses the dated list prices linked in the report, so the cost of your current setup is as accurate as the numbers you enter. The recommendations involve judgment: quality tiers come from public benchmarks, token counts guessed from a description are marked as inferred, and the routing split and 20% committed-capacity discount are stated assumptions. Test a recommended model on your own prompts before moving production traffic.

### Does this use AI?

Only to turn a plain-English description into workload lines, which you review and edit before anything is calculated. The costs and recommendations are plain code. If the AI step fails, the manual form still works.

### Do I have to give my email?

No. You see the full report first. Email is optional and only used to send you the report link or, for low-savings workloads, to tell you when prices drop.

### Are the savings guaranteed?

No. They are list-price estimates based on what you entered. Negotiated contracts, real cache hit rates, quality needs and the work of switching models can all change the result. The committed-capacity discount is an assumption from the assignment, not a live Meterline offer.
