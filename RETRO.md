
## 1. Hardest bug

The toughest issue was getting the AI intake to work on the live site after switching providers. I moved it to GitHub Models, and my first test call came back with a 200, so I thought it was done. Then the live site started showing "The AI intake service did not answer" for every request, and the error had no status code, which made no sense to me at first.

What I suspected first was a wrong key, then that Vercel had not picked up the new key yet. Both were wrong. So I sent the exact same request with curl and printed the whole response instead of just the status. It was HTTP 200 with a plain text body that just said "OK". No answer from any model. My code tried to read that as JSON, failed, and that is why the error had no status.

Next I thought something on my laptop was in the middle, like a proxy. I checked DNS and it pointed to GitHub's real servers, with no proxy. Then I opened the token page on GitHub and it said "Never used". That was the clue: my requests never reached a real API. A quick search showed GitHub Models had been shut down in July 2026, and the address just answers "OK" now.

I switched to OpenRouter, fixed a timeout there (answer 3), and the intake started working in under five seconds.
i learned that a 200 response doesn't always mean everything is working. Now I only trust a real answer.

## 2. Reversed decision

At the start I decided the AI intake would run on Groq, because it is fast and has a free plan. I could not log in to the Groq console, so I had to rethink it. My one rule was that I would not pay for any LLM API for a student project.

I tried Gemini next. Two different keys, and every model gave "403, free tier is not available for this project", even Google's own sample code. Mistral gave "402, you need a subscription". Then I picked GitHub Models because my test request returned a 200, and I thought everything was working fine. But when I tested it properly, it was only returning plain text saying OK, not an actual AI response, and GitHub Models had been retired.

That changed my decision, so I moved to OpenRouter's free models. The trade-off was rate limits. Most free models answered 429 when I tested them, and the one that worked was slow until I turned its reasoning off. I accepted that because the app was built for it from day one: if the AI fails, the user sees a clear message and the manual form still works, and the cost maths never touches the AI anyway. so i thought, it was better to switch providers than continue with something that wasn't actually working, or start paying.

## 3. Intake prompt evolution

The input that broke it was a normal sentence: "We run a customer support chatbot on GPT-6.3 Astra, about 50,000 conversations a month, roughly 1,500 input tokens and 300 output tokens each. Same system prompt every time." On the first OpenRouter model that worked, this came back after 18 seconds as "The AI intake service timed out". The app gives the model 15 seconds.

The prompt itself was fine. The model was a reasoning model, so it spent most of its time thinking before it wrote any JSON. I tested it by hand: with reasoning on it took 6 to 7 seconds even for a tiny request, and with reasoning turned off it answered in 0.76 seconds with correct JSON. So I added "reasoning: enabled false" to the request, but only when the provider is OpenRouter, because OpenAI rejects settings it does not know. I added a test for that. After the fix the same sentence came back in under five seconds as one correct line: GPT-6.3 Astra, 50,000 requests, 1,500 and 300 tokens, with the cache share marked as Inferred.

One issue I found on the form side was the Requests/month field being left empty. The application treated it as zero, and the server changed it to one instead of showing an error. This meant the report could calculate costs using just one request per month, which was clearly wrong.
I fixed this by adding validation to the form before submission. Now users have to enter a valid request volume instead of getting an incorrect report.

## 4. AI coding tools
I used Claude Code as my main coding tool and ChatGPT for quick questions and second opinions. OpenRouter is not a coding tool, it is the free LLM provider the intake runs on.

Claude wrote most of the code and the docs. I gave it the direction, the design idea and the brief, and then I checked what came back. I also used it for the boring setup work: creating the Supabase project, the Resend key, the Vercel settings, and the script that recorded the demo video from the live site.

What I did not trust it with: the prices and the cost maths. Every price had to come from an official pricing page, and the engine has 39 tests, including one that proves savings are not counted twice. I also did not trust it to say something works. I wanted to see it working on the live site.

It was wrong more than once. When I set up the intake, it said GitHub Models worked because the test returned 200. When the live site failed, we printed the full response and it was only the word "OK". The service had been shut down. Another time it put LLM prices from memory into the settings, $0.15 and $0.60, but our own catalog said $0.33 and $0.71, so we fixed it. After that, my rule was simple: no "it works" until I see a real answer.

## 5. Self-rating

- Discipline: 6/10. I shipped something on five different days, but I did most of the build on day one and took two days off over Christmas.
- Code quality: 7/10. The code is typed, the cost engine is tested (39 tests, CI on every push), and I checked what the AI wrote, but some parts like the in-memory rate limiter would need work at bigger scale.
- Design sense: 8/10. The design idea, the paper-and-ink look and how the report should read were mine, and the site scores 96 on mobile Lighthouse.
- Problem-solving: 8/10. When the AI intake kept failing I went through five providers, found the fake "OK" response and the reasoning timeout, and fixed both without paying for anything.
- Product thinking: 7/10. The tool solves a real problem and is honest when there is nothing to save, but I still need more real conversations with people who pay for these APIs.

i would likely to give my self a good observatory on this project and the basic idea of it solving a real problem. the design and the master prompting and the creativeness side was given by me to ai which acted as a employer with the coding and designing part. i gave my complete hours on potential designing sense and problem solving architecture. the code quality is structured and verified by me.
