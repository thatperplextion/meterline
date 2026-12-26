# Go-to-market plan

## Who it is for

The first user is a staff engineer or engineering manager at a Series A to C SaaS company with one or two LLM features in production and an API bill somewhere between $3k and $50k a month. The CTO signs the contract, but the person who needs the tool first is the engineer who can export usage and change which model a feature calls. "AI startups" is too broad: what matters is a live workload with real traffic, because a prototype has no bill to cut.

## The moment they need it

Something just made the bill visible. Finance asks why the OpenAI line doubled, gross margin comes up in a board deck, a provider ships a cheaper model, or a committed-spend renewal lands in the inbox. The engineer then searches for things like "reduce OpenAI API costs", "prompt caching savings calculator" or "cheaper model for classification". Meterline has to answer that search in under two minutes, with the assumptions on screen, because this person will distrust any savings number they cannot check.

## Where they spend time

- Hacker News, especially Show HN and threads about API pricing changes.
- r/LocalLLaMA, r/MachineLearning and r/OpenAI, where cost threads come up every time a model launches.
- Newsletters: Latent Space, The Pragmatic Engineer, TLDR AI and Ben's Bites.
- Discord: Latent Space, the OpenAI developer community and the Hugging Face server.
- On X, the developer-relations accounts of OpenAI, Anthropic, Google AI and Groq, plus the people who post pricing comparisons after each launch.

## First 100 users in 30 days, no budget

The target is 100 completed reports from real workloads, not page views.

Week 1: a Show HN post with one worked example, the exact levers and their order, and a link to PRICING_SOURCES.md. I stay in the thread all day and ship pricing corrections the same day.

Week 2: a short write-up of one finding the tool makes obvious, for example how much a support bot saves by caching its system prompt, posted to r/LocalLLaMA and pitched to Latent Space and TLDR AI as a link item.

Week 3: after every model or price launch, reply in the HN and X threads with a report link for a sample workload ("here is what this price cut means for a 40k-chats-a-month support bot"). Price changes happen most weeks, so this gives a steady reason to post that is not spam.

Week 4: email the users who left an address and ask which number they did not believe. Their answers decide the next fixes.

Rough funnel to sanity-check the goal: 5,000 relevant impressions, 8% visit, 25% complete a report, which is about 100 reports. These are guesses to replace with real numbers in week one.

## A channel only Meterline has

Meterline runs a routing gateway and sells committed capacity, so it already sees real price changes and real traffic mixes. That allows something a generic calculator cannot do: when a provider cuts prices, re-run every saved report and email each person their new number ("your support bot now costs $1,840 less a month"). Each email is a personal reason to come back and share, and the price-alert signup on low-savings reports feeds it.

## Good week-1 numbers

- 25 completed reports from people with real workloads.
- 10 reports shared (a public report URL opened by someone other than its creator).
- 5 people who challenge or correct an assumption.
- 3 calls booked with someone who owns an API budget.

If people start reports but drop out at the token fields, the intake needs work before more reach. If reports get finished but never shared, the result is not useful enough to a second person, usually the one who pays the bill.

## Risks

List prices ignore negotiated discounts and rate limits, and benchmarks do not prove a cheaper model fits a specific prompt. The 20% committed-capacity discount comes from the assignment brief, not from a real Meterline offer. The plan needs real conversations with people who pay for LLM APIs before anyone uses it to forecast revenue.
