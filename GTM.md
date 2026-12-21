# Go-to-market plan

## Target user and buying moment

The initial user is a staff engineer, engineering manager, or platform lead at a Series A–C SaaS company that has shipped one or more LLM features and now sees API spend appear as a material line in its monthly infrastructure bill. The buyer is usually an engineering director or CTO, but the engineer who can export usage and change model routing is the first person who needs the audit. This is intentionally narrower than “AI startups”: the useful signal is an existing production workload, not an experiment with no traffic.

The trigger is a bill increase, a finance question about gross margin, a model launch review, or a renewal discussion with an API provider. The search is concrete: “reduce OpenAI API costs,” “LLM prompt caching savings,” or “cheaper model for classification.” Meterline should meet the user at that moment with a fast estimate that exposes its assumptions rather than claiming a guaranteed saving.

## First 100 users in 30 days

Use one primary distribution mechanism: a shareable, privacy-preserving audit report. Seed the first cohort with one technical Show HN launch and a follow-up post that explains the pricing assumptions and shows a real, reproducible example. Do not buy ads or spray unsolicited messages. Invite readers to enter a workload without signing up; only after results do they see an email form. The report URL strips contact details, makes the levers inspectable, and gives the recipient a reason to share it with a teammate who owns the bill. Each shared report points back to the free audit, creating a product-native loop that competitors cannot reproduce without the same workload-specific result and link-preview surface.

For the first week, manually answer questions in the launch thread and publish corrections when a user finds a pricing edge case. In weeks two and three, post one follow-up with anonymized examples only when a user has explicitly consented; otherwise use a synthetic workload and label it as such. In week four, ask the most engaged users which assumptions made them trust or distrust the estimate. The 100-user goal means 100 completed, non-test workload reports, not page views. A plausible funnel is a few thousand relevant launch impressions, 5–10% landing-page visits, and 20–40% completion among visitors; treat those as hypotheses to replace with observed data.

## Product-native distribution

The channel specific to Meterline is the shared audit itself: every report is a useful artifact for a finance or engineering conversation, includes a rich preview, and links back to a new audit. This is distinct from asking users to “refer a friend”; the recipient gets the actual assumptions and savings analysis that prompted the share. Keep public reports free of email and company details, and make the pricing source and uncertainty visible so sharing builds trust rather than looking like an ad.

## Week-one success criteria

Success is at least 25 completed audits from people with a real workload, 10 report shares, five users who challenge or correct an assumption, and three consented conversations with people responsible for API spend. Track the denominator at each step. If users start audits but abandon before supplying token estimates, improve intake and examples before seeking more reach. If reports are completed but never shared, investigate whether the result is useful to a second stakeholder. These are targets, not results achieved.

## Risks and assumptions

Public price and benchmark data may not represent negotiated contracts, provider limits, or workload quality. Savings are estimates, not promises. The flat 20% committed-capacity assumption is a scenario from the assignment, not a real Meterline offer. Validate the problem and actual purchasing process through real interviews before using this plan to forecast revenue.