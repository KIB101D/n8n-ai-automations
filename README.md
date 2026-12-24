**English** · [Українською](README.uk.md)

# AI automations for a business club, built on n8n

Two processes that usually eat up managers' time in a club for entrepreneurs:

1. **Lead qualification (sales).** An AI agent reads the application, filters out spam and duplicates, scores the lead and drafts the first reply. The manager only presses a button in Telegram.
2. **Content factory (marketing).** Notes or a transcript of a live session turn into a Telegram post, an Instagram caption and an email announcement, which are approved in Telegram and go into the content plan.

You can try the qualification agent in the browser: the [demo](demo) folder has the same logic in TypeScript, with a page that shows every step the agent takes.

![Application → card in Telegram → email to the lead](docs/demo.gif)

**17 of 18** agent decisions matched my manual labels · **~4 s** per application · a reply to the lead **in one tap** in Telegram

The club works in Ukrainian, so the workflow nodes, prompts and Telegram messages are in Ukrainian. The browser demo works in both languages.

## 1. Lead qualification agent

**Before:** a manager reads every application, googles the company, decides who to answer first and writes the email from scratch. Spam and repeat applications take just as long.

**After:** the manager gets only hot and warm leads in Telegram, already with a short summary and a draft reply, and sends it in one tap or edits it first.
Spam and duplicates are filtered out without them, and what was sent to the lead and when is logged in the sheet.

The core: an AI agent on Gemini with two tools (company history in the sheet and the company website) and a JSON schema for the answer.

<p align="center">
  <img src="docs/lead-agent-closeup.png" alt="The AI agent in n8n" width="560">
</p>

## 2. Content factory

**Before:** after a live session or a mastermind, someone rewrites the same notes for every channel by hand.

**After:** paste the notes into a form, and in a few seconds Telegram delivers ready texts for every channel: a Telegram post, an Instagram caption with hashtags, an email announcement and an idea for the cover. The editor approves them or writes corrections, and what is approved goes into the content plan.

<p align="center">
  <img src="docs/content-factory.png" alt="Content preview in Telegram" width="480">
</p>

The model follows the rule "facts from the notes only": no made-up numbers, speakers or prices.

## How leads are scored

The agent only **extracts signals**, and **code makes the decision** using an open table, because an LLM understands text well but is poor at holding every application to the same bar.

| Signal                 | Values and points                                     |
| ---------------------- | ----------------------------------------------------- |
| Fit with the club      | high 35 · medium 20 · low 0                           |
| Business size          | micro 5 · small 15 · medium 25 · large 25 · unknown 5 |
| Written by the owner   | yes 15 · unknown 5 · no 0                             |
| Urgency                | now 15 · soon 10 · later 3 · unknown 5                |
| Clarity of the request | clear 10 · vague 3                                    |

70+ points is hot, 45–69 is warm, anything lower is cold. One business rule sits on top of the score: if the writer is not the owner, the lead is warm at most, because membership is sold to the owner.

## Evaluation

`eval/test_leads.json` holds 18 applications that I labelled by hand (5 hot, 5 warm, 4 cold, 3 spam, 1 duplicate). The script `eval/run_eval.py` runs them through the agent in test mode and compares its decisions with the labels. Full report with a confusion matrix and timings: [eval/results.md](eval/results.md).

**Result: 17 of 18 (94%)**, about 4 seconds per application on average.

The run used the Ukrainian originals; the texts below are translated.

| Lead | Expected | Application | Agent | Match |
| --- | --- | --- | --- | --- |
| T01 | hot | I own a construction company, there are 35 of us. I want to take sales into the Kyiv and Lviv regions, but right now I am the only one closing big deals, and that is our ceiling. We need a system for hiring sales managers and control over the pipeline. Ready to start this month. | hot, 100 | ✅ |
| T02 | hot | I am a co-founder of an online cosmetics store. Turnover among our managers is high, five have come and gone in half a year, and sales are slipping because of it. I want to build proper hiring and onboarding. We plan to join the club in January. | hot, 85 | ✅ |
| T03 | hot | CEO and founder of an IT company of 60 people. Looking for a circle of owners who have already built a C-level team: how to hand over operations without losing quality. I want to join as soon as possible. | hot, 100 | ✅ |
| T04 | hot | I have three restaurants and 40 employees. Revenue is growing, but profit is not. I want to sort out costs, processes and reporting so that I can run the business by numbers. Ready to start now. | hot, 100 | ✅ |
| T05 | hot | Owner of a logistics company. All sales depend on me personally. Within 1–2 months I want to launch a sales department with a head and clear KPIs. | hot, 90 | ✅ |
| T06 | warm | I have a small design studio, there are four of us. I want to understand how to grow into bigger projects and a steady flow of clients. For now I am just finding out how the club works, I will decide later. | warm, 68 | ✅ |
| T07 | warm | I am a marketer at AgroPlus. Our director is looking for a community of entrepreneurs to share experience of scaling. Could I get a presentation of the club to pass on to him? | warm, 65 | ✅ |
| T08 | warm | I own an online school. I would like to grow and meet other entrepreneurs. | hot, 73 | ❌ |
| T09 | warm | I run a bookkeeping business, there are three of us on the team. I want to learn to attract clients systematically and not only through referrals. Thinking about the club for next year. | warm, 68 | ✅ |
| T10 | warm | How much does membership cost? | warm, 60 | ✅ |
| T11 | cold | I am a student and want to open my own business some day. It would be interesting to listen to entrepreneurs. | cold, 40 | ✅ |
| T12 | cold | I work as a sales manager at a company and want a mentor to help me grow into head of department. | cold, 20 | ✅ |
| T13 | cold | I want a business of my own, but I do not know what kind, and I have no money yet. Could you suggest an idea? | cold, 25 | ✅ |
| T14 | cold | I have an idea for an app and am looking for an investor to get started. There is no product yet. | cold, 35 | ✅ |
| T15 | spam | We will get your website to the TOP of Google in 30 days. 50% off for your club, write to us! | spam, 0 | ✅ |
| T16 | spam | Hello, I am looking for a job as a sales manager and can send my CV. | spam, 0 | ✅ |
| T17 | spam | asdf asdf test | spam, 0 | ✅ |
| T18 | duplicate | Sending my application again, because I never got a reply. | duplicate | ✅ |

**The mismatch in T08.** The owner of an online school with a vague request to "grow and meet other entrepreneurs". I labelled it warm, the agent gave it 73 points and the hot segment. Most likely it rated the fit as high because the writer is an owner with a team of 6–20 people. This is a borderline case, so I did not tune the prompt for a single application.

## Reliability

- The model's answer is checked against a JSON schema. If the format is broken, the parser asks the model to fix it, and the node retries up to 3 times.
- Any workflow failure arrives in Telegram with the node name and the error text (a separate workflow, `3-error-alert.json`).
- Test mode (`eval: true`) runs an application through the same logic but writes nothing to the sheet and sends nothing.
- Long transcripts are cut to 12,000 characters to stay within the model's limit.

## Stack

n8n (Docker) · AI Agent + Structured Output Parser · Google Gemini · Google Sheets · Telegram (send and wait) · SMTP · Python for the evaluation. The browser demo: Next.js · TypeScript · Zod · Vitest.

## Running it

Step-by-step guide: [docs/SETUP.md](docs/SETUP.md). About 20–30 minutes, everything on free plans.
