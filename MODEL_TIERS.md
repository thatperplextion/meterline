# Model quality tiers

For each of the six task types, every catalog model is placed in one of three tiers:

| Tier | Meaning | Eligible when the requirement is |
| --- | --- | --- |
| **frontier** | Top quality for the task; mistakes are expensive. | "Must stay frontier" (frontier only) |
| **mid** | Good production quality at a much lower price. | "Good enough is fine" (frontier + mid) |
| **budget** | Cheapest models that work for simple, well-scoped tasks; validate on your data. | "Cheapest that works" (all tiers) |

The engine chooses the **cheapest eligible model by list-price cost** for the line. It never recommends a model outside the eligible tiers, and it never recommends an upgrade.

The source of truth is `src/lib/catalog.ts` (`TIER_PLACEMENTS`, `TASK_EVIDENCE`). Checked **2026-12-21**. Placement is a judgment call built from public benchmarks; it is not an eval on your data.

## Matrix

`F` = frontier, `M` = mid, `B` = budget. Column order: chat, classification/extraction, summarisation, code generation, RAG/Q&A, agentic/multi-step.

| Model | Provider | Chat | Class. | Summ. | Code | RAG | Agentic |
| --- | --- | :-: | :-: | :-: | :-: | :-: | :-: |
| Claude Fable 5.2 | Anthropic | F | F | F | F | F | F |
| GPT-6.3 Astra | OpenAI | F | F | F | F | F | F |
| Gemini 4 Neon | Google | F | F | F | F | F | F |
| Gemini 4 Carbon | Google | F | F | F | F | F | F |
| Claude Opus 5.5 | Anthropic | F | F | F | F | F | F |
| GPT-6.2 Sol | OpenAI | M | M | M | M | M | M |
| Claude Sonnet 5.5 | Anthropic | M | M | M | M | M | M |
| Gemini 4 Hydrogen | Google | M | M | M | M | M | M |
| GPT-6.1 Terra | OpenAI | M | M | M | M | M | M |
| DeepSeek V4.1 Flash | DeepSeek | M | M | M | M | M | M |
| Mistral Large 4 | Mistral | M | M | M | M | M | M |
| DeepSeek V4 Pro | DeepSeek | B | M | M | M | M | M |
| GPT-6 Luna | OpenAI | B | B | B | B | B | B |
| Claude Haiku 5.5 | Anthropic | B | B | B | B | B | B |
| Gemini 3.5 Flash-Lite | Google | B | B | B | B | B | B |
| Mistral Small 4 | Mistral | B | B | B | B | B | B |
| Ministral 3 8B | Mistral | B | B | B | B | B | B |
| GPT-OSS 120B (Groq) | Groq | B | B | B | B | B | B |
| GPT-OSS 20B (Groq) | Groq | B | B | B | B | B | B |

## Evidence per model

Each placement uses the evidence below. For **code** and **agentic**, task-specific evidence replaces the default for the models listed in the second table. These strings and URLs are exactly what the report shows next to each option.

### Default evidence (chat, classification, summarisation, RAG; also code/agentic where no override)

| Model | Evidence | Source |
| --- | --- | --- |
| Claude Fable 5.2 | LLMs Ranked intelligence 65 (#1 of 51), LMArena 1502 | <https://llmsranked.com/leaderboard/> |
| GPT-6.3 Astra | LLMs Ranked intelligence 64 (#2), GPQA Diamond 96.5% | <https://www.benchleader.com/benchmarks/gpqa_diamond> |
| Gemini 4 Neon | LLMs Ranked intelligence 62 (#3), LMArena 1512, coding 52.7 | <https://llmsranked.com/leaderboard/> |
| Gemini 4 Carbon | LLMs Ranked intelligence 60, LMArena 1527, GPQA Diamond 96.5% | <https://www.benchleader.com/benchmarks/gpqa_diamond> |
| Claude Opus 5.5 | LLMs Ranked intelligence 59, LMArena 1507, coding 51.8 | <https://llmsranked.com/leaderboard/> |
| GPT-6.2 Sol | LLMs Ranked intelligence 57, GPQA Diamond 96.2% | <https://llmsranked.com/leaderboard/> |
| Claude Sonnet 5.5 | LLMs Ranked intelligence 55, LMArena 1473, coding 51.2 | <https://llmsranked.com/leaderboard/> |
| Gemini 4 Hydrogen | LLMs Ranked intelligence 54, LMArena 1490, GPQA Diamond 96.8% (#1 tie) | <https://www.benchleader.com/benchmarks/gpqa_diamond> |
| GPT-6.1 Terra | LLMs Ranked intelligence 51, LMArena 1474, GPQA Diamond 94.3% | <https://llmsranked.com/leaderboard/> |
| DeepSeek V4.1 Flash | LLMs Ranked intelligence 41 for DeepSeek V4.1 Flash (1214); BenchLM coding 86 | <https://llmsranked.com/leaderboard/> |
| Claude Haiku 5.5 | LLMs Ranked intelligence 37, LMArena 1421, coding 34.3 | <https://llmsranked.com/leaderboard/> |
| GPT-6 Luna | LLMs Ranked intelligence 28, LMArena 1443, GPQA Diamond 90.5% | <https://llmsranked.com/leaderboard/> |
| Mistral Large 4 | LLMs Ranked intelligence 26, LMArena 1424, GPQA Diamond 90.2% | <https://llmsranked.com/leaderboard/> |
| DeepSeek V4 Pro | LLMs Ranked GPQA Diamond 91.7%, LMArena 1464; SWE-bench Verified 80.6% (V4 Pro build) | <https://llmleaderboard.com/benchmarks/swe-bench-verified> |
| Mistral Small 4 | GPQA Diamond 76.9% on the independent Artificial Analysis evaluation | <https://llmleaderboard.com/benchmarks/gpqa-diamond> |
| Gemini 3.5 Flash-Lite | LLMs Ranked intelligence 12, LMArena 1455 | <https://llmsranked.com/leaderboard/> |
| Ministral 3 8B | Mistral's smallest model; no independent benchmark row found, placed budget by provider positioning and price | <https://docs.mistral.ai/models/ministral-3-8b-25-12> |
| GPT-OSS 120B (Groq) | GPQA Diamond 78.2% (independent AA evaluation); LLMs Ranked intelligence 4, LMArena 1352 | <https://llmleaderboard.com/benchmarks/gpqa-diamond> |
| GPT-OSS 20B (Groq) | GPQA Diamond 68.8% (independent AA evaluation) | <https://llmleaderboard.com/benchmarks/gpqa-diamond> |

### Code generation evidence (overrides)

| Model | Evidence | Source |
| --- | --- | --- |
| GPT-6.3 Astra | Vals AI Terminal-Bench 4.1 71.7% (#1); BenchLM coding 96.3 (#1) | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| Claude Fable 5.2 | Vals AI Terminal-Bench 4.1 66.2% (#2); BenchLM coding 92.2 | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| Gemini 4 Neon | BenchLM coding 92.7 (#2); Vals AI Terminal-Bench 4.1 63.6% | <https://benchlm.ai/coding> |
| Gemini 4 Carbon | Vals AI Terminal-Bench 4.1 64.1%; BenchLM coding 92.2 | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| Claude Opus 5.5 | Vals AI Terminal-Bench 4.1 62.1%; BenchLM coding 87.7 | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| Claude Sonnet 5.5 | Vals AI Terminal-Bench 4.1 63.6%; BenchLM coding 86.1 | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| GPT-6.2 Sol | Vals AI Terminal-Bench 4.1 58.1%; BenchLM coding 81.9 | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| DeepSeek V4.1 Flash | BenchLM coding 86 for DeepSeek V4.1 Flash 1214 | <https://benchlm.ai/coding> |
| GPT-6.1 Terra | BenchLM coding 80.6 | <https://benchlm.ai/coding> |
| DeepSeek V4 Pro | SWE-bench Verified 80.6% (DeepSeek V4 Pro build) | <https://llmleaderboard.com/benchmarks/swe-bench-verified> |
| Gemini 4 Hydrogen | Vals AI Terminal-Bench 4.1 top-12 finish; LLMs Ranked coding 45.4 | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| Mistral Large 4 | LLMs Ranked coding 18.9, intelligence 26 | <https://llmsranked.com/leaderboard/> |
| GPT-OSS 120B (Groq) | SWE-bench Verified 33.6% (Vals AI, mini-SWE-agent) | <https://llmbenchmark.ai/models/gpt-oss-120b> |

### Agentic / multi-step evidence (overrides)

| Model | Evidence | Source |
| --- | --- | --- |
| GPT-6.3 Astra | Vals AI Terminal-Bench 4.1 71.7% (#1) | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| Claude Fable 5.2 | Vals AI Terminal-Bench 4.1 66.2% (#2) | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| Gemini 4 Carbon | Vals AI Terminal-Bench 4.1 64.1% (#4) | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| Gemini 4 Neon | Vals AI Terminal-Bench 4.1 63.6% (#6) | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| Claude Opus 5.5 | Vals AI Terminal-Bench 4.1 62.1% (#8) | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| Claude Sonnet 5.5 | Vals AI Terminal-Bench 4.1 63.6% (#7) | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| GPT-6.2 Sol | Vals AI Terminal-Bench 4.1 58.1% (#9) | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| DeepSeek V4.1 Flash | LLMs Ranked intelligence 41 (V4.1 Flash 1214); DeepSeek reports Terminal-Bench 4.1 61.1 | <https://llmsranked.com/leaderboard/> |
| Gemini 4 Hydrogen | Vals AI Terminal-Bench 4.1 top-12 finish | <https://www.vals.ai/benchmarks/terminal-bench-4-1> |
| DeepSeek V4 Pro | SWE-bench Verified 80.6% (DeepSeek V4 Pro build) | <https://llmleaderboard.com/benchmarks/swe-bench-verified> |

## Judgment calls

1. **Gemini 4 Neon is frontier, not mid.** It is cheaper than every other frontier model ($3/$15), but it ranks #3 on LLMs Ranked's intelligence index (62), #2 on BenchLM coding (92.7) and 63.6% on Terminal-Bench 4.1. Price does not decide tier; evidence does. This makes "must stay frontier" cheaper for many workloads.
2. **Mistral Large 4 is mid, even though it is Mistral's flagship.** Its intelligence index is 26 and LMArena 1424, far below the frontier group, but it has GPQA Diamond 90.2% and a 1M context. Placing it in frontier would let "must stay frontier" recommend it as an equal to Fable 5.2 or GPT-6.3 Astra, which the benchmarks do not support. Placing it in budget would hide a capable, cheap model from "good enough" buyers. Mid is the honest slot.
3. **DeepSeek V4 Pro is mid everywhere except chat, where it is budget.** Its intelligence index (23) is low and below DeepSeek V4.1 Flash (41), so for general chat it is only a budget option. For code, agentic, RAG, summarisation and classification, its GPQA (91.7%), Arena (1464) and SWE-bench Verified result (80.6% for the V4 Pro build) support a mid placement at $1.32/$3.96.
4. **DeepSeek V4.1 Flash is mid, not budget.** Intelligence index 41 puts it above Mistral Large 4 and near Gemini 4 Hydrogen on general ability, at $0.30/$1.20 with a $0.006 cache read. This makes it the usual recommendation for "good enough is fine" chat and classification lines. The trade-off is data-residency and provider-risk concerns that the model does not price in; the report shows the routing split and evidence so the visitor can judge.
5. **GPT-OSS 120B and 20B are budget only.** They are open-weight and very cheap on Groq, but GPQA Diamond (78.2% / 68.8%), Arena (1352) and SWE-bench (33.6%) are well below mid-tier models. They can still appear in the top-three list for "cheapest that works".
6. **Mistral Small 4 is budget, not mid,** despite being Mistral's mid-tier slot: GPQA Diamond 76.9% and no published cache price put it with the budget group. Ministral 3 8B has no independent benchmark row we could find; it is placed budget by provider positioning (smallest model) and price, and the evidence column says so.
7. **Groq's Llama models are not tiered** because Groq lists them as Enterprise (contact sales) with no public price. GPT-OSS on Groq is the open-weight representative.
8. **Classification and extraction do not get easier tiers than chat.** Smaller models are usually enough for extraction, and the model's own quality requirement ("cheapest that works") already unlocks budget models. Lowering the tier labels themselves would silently push budget models to users who asked for frontier quality.
9. **Benchmarks are noisy and generic.** A tier says "this model is in the same quality band on public benchmarks for this kind of task". It is not a guarantee for a specific domain. Before switching, run the recommended model on 50–100 real inputs and compare. The report's trade-off column for budget models says this.
10. **Refreshing tiers.** When a new model appears or a price changes, update `src/lib/catalog.ts` and this file. `catalog.test.ts` enforces the structure (every placement has evidence and an `https` source; each task/requirement has at least three eligible models).

## Routing split by task type

Routing is only used when the requirement is "good enough is fine", the recommended model is mid-tier, and a budget model is cheaper. The share is the part of traffic that goes to the cheapest budget model after caching and batch; the rest stays on the recommended model.

| Task type | Easy share | What counts as "easy" | Why this split |
| --- | :-: | --- | --- |
| Chat | 35% | Short, low-stakes turns (greetings, FAQs, small talk) | About a third of chat turns need no deep reasoning. |
| Classification / extraction | 40% | Clear, high-confidence items | Most items are unambiguous; low-confidence items stay on the stronger model. |
| Summarisation | 25% | Short, routine documents | Routine short documents summarise well on a small model; long or sensitive ones stay. |
| RAG / Q&A | 25% | Answers found in one retrieved passage | Single-passage questions are easy; multi-hop and low-score retrievals stay. |
| Code generation | 15% | Boilerplate snippets and test scaffolding | Only simple, well-specified snippets are routed; design and debugging stay. |
| Agentic / multi-step | 10% | Single-step tool calls | Only simple one-step tool calls are routed; planning and multi-step loops stay. |

These splits are judgment calls, not measured shares. They are deliberately conservative. The report states the split, the target model, the easy-request definition and the monthly saving for every line that uses routing.
