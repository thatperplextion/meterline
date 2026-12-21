# Product metrics

## North Star

**Monthly qualified workload reports completed.** Count reports that contain at least one valid workload line, show the full cost breakdown, and use non-default traffic inputs or are explicitly marked as an illustrative example. This measures the promised outcome: a user gets a usable, inspectable estimate. It is better than daily active users for a tool people may only need a few times per year. Do not count page views, automated tests, or abandoned drafts.

## Input metrics

1. **Audit start-to-completion rate:** completed reports divided by sessions that start entering a workload. Segment plain-English intake versus manual entry to find where token estimates create friction.
2. **Share rate:** unique report shares or visits from a report's social preview divided by completed reports. This tests whether the result is valuable to another person, not just whether the share button is clicked.
3. **Qualified lead rate:** consented lead submissions and call requests from reports with substantial estimated savings divided by completed reports in that savings band. Keep low-savings price-alert signups separate from sales leads.

## Instrument first

Record privacy-conscious events for audit started, intake mode selected, intake success/fallback reason, report completed, report savings band, share-link copied, lead submitted, and call CTA selected. Use an opaque report id for event joining; do not send email, company, workload text, or raw IP addresses to analytics. Define retention and consent before adding a third-party analytics vendor. The current app does not yet implement this event instrumentation, so these metrics are a proposed plan, not measured results.

## Change-direction threshold

After 100 qualified completed reports and at least 10 real user conversations, change the product direction if fewer than 10% of target users say the estimate changed a decision, or if fewer than 2% of high-savings reports lead to a qualified call despite clear pricing evidence and a visible CTA. First test trust, data quality, and buyer authority; do not respond by manufacturing savings or adding more AI. If the audit has strong completion but weak sharing, focus on making assumptions and evidence easier to forward. Review this threshold after real baseline data exists.