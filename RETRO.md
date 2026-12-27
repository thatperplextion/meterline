
## 1. Hardest bug

The toughest issue was getting AI intake to work after switching providers. GitHub Models returned a fake success response, which made debugging confusing. After some testing, I found out the service had been retired. I then switched to OpenRouter but faced timeouts. Disabling reasoning for that provider fixed it, and the intake started working in under five seconds.
i thought, A 200 response doesn't always mean everything is working.

I used AI tools to help understand errors and implement fixes. I handled the testing, checked the API responses and verified that everything worked properly.


## 2. Reversed decision
Initially, I decided to use GitHub Models for the AI intake because my test request returned a 200 response. I thought everything was working fine. But when I tested it properly, I found that it was only returning plain text saying OK, not an actual AI response. I also discovered that GitHub Models had been retired.
That changed my decision, so I moved to OpenRouter. The trade-off was that I had to deal with rate limits and some model timeouts. so i thought, it was better to switch providers than continue with something that wasn't actually workin

## 3. Intake prompt evolution
One issue I found was the Requests/month field was left empty. The application treated it as zero, and the server changed it to one instead of showing an error. This meant the report could calculate costs using just one request per month, which was clearly wrong.
I fixed this by adding validation to the form before submission. Now users have to enter a valid request volume instead of  getting an incorrect report.

## 4. AI coding tools
i used claude, chagpt, openrouter. I made sure it was only sent to OpenRouter and verified it with a test. I also tested the actual API responses myself before considering the issue fixed.
## 5. Self-rating
i would likely to give my self a good observatory on this project and the basic idea of it solving a real problem. the deign and the master prompting and the creativeness side was given by me to ai which acted as a employer with the coding and designing part. i gave my complete hours on potential designing sense and problem solving architecture. the code quality is stuctured and verified by me.
