# Product metrics

## North Star

Qualified reports completed per month: reports with at least one valid workload line and a full cost breakdown, where the traffic inputs were changed from the defaults. This counts the thing the tool promises, a usable estimate for a real workload. Most people need it a few times a year (after a bill spike or a model launch), so daily active users would only measure noise. Page views, test runs and abandoned drafts do not count.

## Input metrics

1. Completion rate: completed reports divided by sessions that start a workload, split by plain-English intake versus the manual form. If people drop at the token fields, the intake is not doing its job.
2. Share rate: reports whose public URL is opened by someone other than the creator, divided by completed reports. Opens count, not share-button clicks, because the question is whether a second person found the report useful.
3. Qualified lead rate: emails and call requests from reports saving over $1,000 a month, divided by completed reports in that band. Price-alert signups from low-savings reports are tracked separately so they do not inflate the sales number.

## What I would instrument first

Seven events: workload started, intake mode chosen, intake result (success or the fallback reason), report completed with its savings band, public report opened, lead submitted, call requested. Events are joined on the opaque report id. Email, company name, workload text and raw IP addresses never go to analytics. The app does not record these events yet, so everything here is a plan, not measured data.

## When I would change direction

After 100 qualified reports and 10 conversations with users:

- If fewer than 10% of target users say the estimate changed a decision, the problem or the trust in the numbers is wrong, and more traffic will not fix it.
- If fewer than 2% of high-savings reports lead to a qualified call even with a visible call offer, the report is not the right lead source for Meterline, and I would test the price-alert list as the main lead source instead.
- If completion is high but sharing stays near zero, I would make the assumptions and evidence easier to forward to the person who owns the bill.

What I would not do is raise the savings figures or add more AI to make the numbers look better.
