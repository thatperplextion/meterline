# Unit economics

Meterline is fictional, so every number here is an assumption, not company data. I have no customer contracts, provider quotes or conversion data. The 20% committed-capacity discount in the app is what the customer saves; it is not Meterline's margin.

## What a customer is worth

Assume a converted customer routes $20,000 a month of LLM spend through Meterline's committed capacity, and Meterline keeps 8% of that volume after paying the provider and funding the customer's 20% discount.

- Gross profit: $20,000 × 8% = $1,600 a month, or $19,200 a year.
- Contribution after support, payments and account management (70% of gross profit): $1,120 a month, or $13,440 a year.

The 8% margin is the biggest unknown. If real provider terms only leave 4%, every figure below halves.

## Acquisition cost by channel

All four GTM channels cost founder time, not ad spend. I price time at $100 an hour and assume each channel's report share from the 30-day plan.

| Channel | Hours in 30 days | Cost | Completed reports | Cost per report |
|---|---|---|---|---|
| Show HN launch and thread | 12 | $1,200 | 45 | $27 |
| Reddit and newsletter write-up | 10 | $1,000 | 25 | $40 |
| Replies on price-launch threads | 10 | $1,000 | 20 | $50 |
| Price-drop alert emails | 8 | $800 | 10 | $80 |
| Total | 40 | $4,000 | 100 | $40 |

Alerts look expensive at first because the list is small. They get cheaper every month because one email reaches every saved report.

## Conversions needed

Assume 5% of completed reports book a qualified call and 25% of calls become customers. That is 1.25% of reports, or 1.25 customers from the first 100.

- CAC: $4,000 / 1.25 = $3,200 per customer.
- Payback: $3,200 / $1,120 = about 2.9 months of contribution.

To stay profitable I want CAC below six months of contribution, $6,720. At $40 per report, that means at least 0.6% of reports must become customers (for example 3% book a call and 20% of calls close). Below that, the tool costs more than it brings in. Report-to-call and call-to-customer have to be measured separately, because a high call rate with weak closes means the wrong people are booking.

## What has to be true for $1M ARR in 18 months

I define ARR as Meterline's own revenue (its 8% margin), not the API volume routed through it, which would be twelve times larger.

- $1,000,000 / $19,200 per customer = 53 active customers by month 18.
- At 1.25% report-to-customer, that needs 4,240 completed reports, about 236 a month on average, more in later months as the channels grow.
- With 2% monthly churn, about 60 customers have to be won to have 53 left.

For that to work:

1. Average customer spend really is near $20,000 a month. A $5,000 average would need four times the customers.
2. The 8% margin survives after the 20% customer discount.
3. Report volume grows past the launch spike, mostly through the price-alert loop, since launches do not repeat.
4. Teams are willing to route production traffic through a third party, which only real conversations can confirm.

## What to validate first

Real spend bands from interviews, who signs committed-use contracts, Meterline's true margin, sales-cycle length and churn. Until those exist, treat every number above as a placeholder.
