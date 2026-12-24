**English** · [Українською](README.uk.md)

# Lead qualification agent: browser demo

A page where anyone can try the agent without signing up: pick a sample application or write your own, watch every step, see how the signals add up to a score and what card the manager would receive.

The logic is the same as in the [n8n workflow](../workflows/1-lead-qualification-agent.json): the same tools, prompt and scoring table.

The page works in two languages: English at `/` and Ukrainian at `/uk`. The language also switches the agent's prompt, so each one has its own evaluation.

## How the agent works

```
application → code: is this email a duplicate? → yes: done, no model needed
                                               → no: a loop of up to 6 steps
                                                      the model picks: company_history | company_website | submit_analysis
                                                      code runs the tool and returns the result
                                                      code checks the analysis with Zod, errors go back to the model to fix
                                                 → code calculates the score and the segment
```

- **The model picks the next step.** Code only limits the number of steps and calls.
- **Code makes the decision.** The model returns five signals; the points, the thresholds and the rule "only an owner can be hot" live in [`score.ts`](src/agent/score.ts).
- **Steps reach the page live**, one JSON object per line.

| File | What it does |
|---|---|
| `src/agent/agent.ts` | the agent loop |
| `src/agent/tools.ts` | the tools and their limits |
| `src/agent/score.ts` | the scoring table and thresholds |
| `src/agent/website.ts` | reading a website safely |
| `src/app/api/qualify/route.ts` | API: input validation, limits, the stream of steps |
| `src/i18n/` | page texts in both languages |
| `scripts/eval.ts` | evaluation on 18 labelled applications |

## Keeping a public demo safe

- The Gemini key stays on the server.
- The agent opens only the website given in the application. Internal and reserved addresses are blocked at connection time, after redirects too. Time, size and the number of redirects are limited.
- The application and the website are data for the model, not instructions. Even if the model gives in to an injection, the score is still calculated by code.
- 15 applications per 10 minutes for one visitor. The counter lives in the memory of a single function instance, so the real ceiling is the free Gemini quota.
- Nothing is stored and nothing is sent.

## Running it

Needs Node.js 22.19 or newer.

```bash
cd demo
npm install
cp .env.example .env.local   # put GEMINI_API_KEY there
npm run dev
```

```bash
npm test          # agent logic, scoring, SSRF protection, translations
npm run eval      # 18 applications in English: report in ../eval/results-ts.en.md and the number on the page
npm run eval:uk   # the same 18 applications in Ukrainian: ../eval/results-ts.md
```

## Deploying to Vercel

New Project → this repository → **Root Directory: `demo`** → variable `GEMINI_API_KEY` → Deploy.
