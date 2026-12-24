**English** · [Українською](SETUP.uk.md)

# Setup from scratch

Everything is free: n8n in Docker, a Cloudflare tunnel without sign-up, Gemini on a free key, Google Sheets through a service account.

## 1. Google Sheet

1. Create an empty Google Sheet.
2. File → Import → Upload → `sheets/Leads.csv` → "Insert new sheet(s)". Rename the sheet to `Leads`.
3. Do the same for `sheets/ContentPlan.csv`, sheet name `ContentPlan`.
4. Copy the spreadsheet ID from the address: `https://docs.google.com/spreadsheets/d/THIS_ID/edit`.

`Leads` already contains two "old" leads. The evaluation needs one of them to check duplicates.

## 2. Google service account

1. [console.cloud.google.com](https://console.cloud.google.com) → new project.
2. APIs & Services → Library → enable **Google Sheets API** and **Google Drive API**.
3. IAM & Admin → Service Accounts → Create. No roles are needed.
4. Open the account → Keys → Add key → JSON. A key file will be downloaded.
5. Share the spreadsheet with the service account email (`...@...iam.gserviceaccount.com`) as an Editor.

## 3. Telegram bot

1. Message [@BotFather](https://t.me/BotFather) → `/newbot` → save the token.
2. Send `/start` to your bot, otherwise it cannot write to you.
3. Find your chat ID, for example with [@userinfobot](https://t.me/userinfobot).

## 4. Gemini key

[aistudio.google.com/apikey](https://aistudio.google.com/apikey) → Create API key.

## 5. Email (for replies to leads)

Gmail needs two-factor authentication and an [app password](https://myaccount.google.com/apppasswords). SMTP: `smtp.gmail.com`, port `465`, SSL on.

## 6. Start n8n and the tunnel

```bash
cp .env.example .env
docker compose up -d tunnel
docker compose logs tunnel | grep trycloudflare.com
```

Copy the `https://....trycloudflare.com` address into `.env` as `WEBHOOK_URL` (with a trailing slash), then:

```bash
docker compose up -d n8n
```

n8n opens at [localhost:5678](http://localhost:5678). Create the owner account.

> The tunnel is needed for the buttons in Telegram: Telegram does not open links to `localhost`. The address of a quick tunnel changes when the `tunnel` container restarts; update `WEBHOOK_URL` and restart `n8n` when that happens.

## 7. Credentials in n8n

Create them **before the import** and use exactly these names, then the workflows will pick them up automatically:

| Name | Type in n8n | What to enter |
| --- | --- | --- |
| `Gemini API` | Google Gemini(PaLM) Api | the key from step 4 |
| `Google Sheets (service account)` | Google Service Account API | `client_email` and `private_key` from the JSON in step 2 |
| `Telegram Bot` | Telegram API | the token from step 3 |
| `SMTP` | SMTP | the details from step 5 |

## 8. Import the workflows

Workflows → Import from File, one by one, all files from `workflows/`.

In every node called **`Налаштування`** (Settings), enter the spreadsheet ID, your chat ID and the sender's email.

In workflows 0, 1 and 2: Settings → Error workflow → `3. Сповіщення про помилки` (Error alerts).

Publish workflows 0, 1 and 2.

## 9. Check

- Application form: `WEBHOOK_URL` + `form/lead-form`
- Content factory: `WEBHOOK_URL` + `form/content-factory`
- Evaluation of the agent (writes nothing to the sheet or Telegram):

```bash
python3 eval/run_eval.py
```

The report is saved to `eval/results.md`.

If Gemini answers with an error about the model, pick another available model in the `Gemini` node. If you hit the free plan limits, make the pause longer: `python3 eval/run_eval.py --pause 8`.
