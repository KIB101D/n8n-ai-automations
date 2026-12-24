[English](SETUP.md) · **Українською**

# Запуск з нуля

Усе безкоштовне: n8n у Docker, тунель Cloudflare без реєстрації, Gemini на безкоштовному ключі, Google Sheets через сервісний акаунт.

## 1. Google таблиця

1. Створіть порожню Google таблицю.
2. Файл → Імпорт → Завантажити → `sheets/Leads.csv` → «Вставити нові аркуші». Перейменуйте аркуш на `Leads`.
3. Те саме для `sheets/ContentPlan.csv`, аркуш `ContentPlan`.
4. Скопіюйте ID таблиці з адреси: `https://docs.google.com/spreadsheets/d/ЦЕ_ID/edit`.

У `Leads` уже є два «старі» ліди. Один із них потрібен тестовому прогону, щоб перевірити дублікати.

## 2. Сервісний акаунт Google

1. [console.cloud.google.com](https://console.cloud.google.com) → новий проєкт.
2. APIs & Services → Library → увімкніть **Google Sheets API** і **Google Drive API**.
3. IAM & Admin → Service Accounts → Create. Ролі не потрібні.
4. Відкрийте акаунт → Keys → Add key → JSON. Завантажиться файл з ключем.
5. Поділіться таблицею з email сервісного акаунта (`...@...iam.gserviceaccount.com`) з правом «Редактор».

## 3. Telegram-бот

1. Напишіть [@BotFather](https://t.me/BotFather) → `/newbot` → збережіть токен.
2. Напишіть своєму боту `/start`, інакше він не зможе вам писати.
3. Дізнайтеся свій chat ID, наприклад через [@userinfobot](https://t.me/userinfobot).

## 4. Ключ Gemini

[aistudio.google.com/apikey](https://aistudio.google.com/apikey) → Create API key.

## 5. Пошта (для відповідей лідам)

Для Gmail потрібна двофакторна автентифікація і [пароль застосунку](https://myaccount.google.com/apppasswords). SMTP: `smtp.gmail.com`, порт `465`, SSL увімкнено.

## 6. Запуск n8n і тунелю

```bash
cp .env.example .env
docker compose up -d tunnel
docker compose logs tunnel | grep trycloudflare.com
```

Скопіюйте адресу `https://....trycloudflare.com` у `.env` як `WEBHOOK_URL` (зі слешем у кінці), потім:

```bash
docker compose up -d n8n
```

n8n відкриється на [localhost:5678](http://localhost:5678). Створіть акаунт власника.

> Тунель потрібен для кнопок у Telegram: Telegram не відкриває посилання на `localhost`. Адреса швидкого тунелю змінюється після перезапуску контейнера `tunnel`, тоді оновіть `WEBHOOK_URL` і перезапустіть `n8n`.

## 7. Облікові дані в n8n

Створіть їх **до імпорту** і назвіть саме так, тоді воркфлоу підхоплять їх автоматично:

| Назва | Тип у n8n | Що вписати |
| --- | --- | --- |
| `Gemini API` | Google Gemini(PaLM) Api | ключ з кроку 4 |
| `Google Sheets (service account)` | Google Service Account API | `client_email` і `private_key` з JSON кроку 2 |
| `Telegram Bot` | Telegram API | токен з кроку 3 |
| `SMTP` | SMTP | дані з кроку 5 |

## 8. Імпорт воркфлоу

Workflows → Import from File, по черзі всі файли з `workflows/`.

У кожному вузлі **«Налаштування»** вкажіть ID таблиці, свій chat ID і email відправника.

У воркфлоу 0, 1 і 2: Settings → Error workflow → `3. Сповіщення про помилки`.

Опублікуйте (Publish) воркфлоу 0, 1 і 2.

## 9. Перевірка

- Форма заявки: `WEBHOOK_URL` + `form/lead-form`
- Контент-фабрика: `WEBHOOK_URL` + `form/content-factory`
- Тестовий прогін агента (нічого не пише в таблицю і Telegram):

```bash
python3 eval/run_eval.py
```

Звіт збережеться в `eval/results.md`.

Якщо Gemini відповідає помилкою про модель, виберіть іншу доступну модель у вузлі `Gemini`. Якщо впираєтеся в ліміти безкоштовного тарифу, збільште паузу: `python3 eval/run_eval.py --pause 8`.
