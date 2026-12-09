"""Тестовий прогін агента кваліфікації лідів.

Надсилає заявки з test_leads.json на webhook воркфлоу з прапорцем eval=true
(воркфлоу відповідає результатом і нічого не пише в таблицю й Telegram),
порівнює сегмент агента з ручною розміткою і зберігає звіт у results.md.

Запуск:  python3 eval/run_eval.py [--url http://localhost:5678/webhook/lead]
Потрібен лише Python 3.8+, без сторонніх бібліотек.
"""
import argparse
import json
import time
import urllib.request
from collections import Counter
from pathlib import Path

HERE = Path(__file__).parent
LABELS = ["hot", "warm", "cold", "spam", "duplicate"]
UA = {"hot": "гарячий", "warm": "теплий", "cold": "холодний", "spam": "спам", "duplicate": "дублікат"}


def post(url, payload, timeout):
    req = urllib.request.Request(
        url,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default="http://localhost:5678/webhook/lead")
    ap.add_argument("--timeout", type=int, default=120)
    ap.add_argument("--pause", type=float, default=4.0, help="пауза між заявками, щоб не впертися в ліміти безкоштовного Gemini")
    args = ap.parse_args()

    leads = json.loads((HERE / "test_leads.json").read_text(encoding="utf-8"))
    rows = []
    for i, lead in enumerate(leads, 1):
        payload = {k: v for k, v in lead.items() if k not in ("id", "expected")}
        payload.update(eval=True, source="eval", lead_id="EVAL-" + lead["id"])
        t0 = time.time()
        try:
            res = post(args.url, payload, args.timeout)
            got, score, err = res.get("segment"), res.get("score"), ""
        except Exception as e:  # noqa: BLE001
            got, score, err = "error", None, str(e)[:120]
        dt = time.time() - t0
        ok = got == lead["expected"]
        rows.append({"id": lead["id"], "expected": lead["expected"], "got": got, "score": score, "sec": dt, "ok": ok, "err": err})
        print(f"[{i:02}/{len(leads)}] {lead['id']} очікували={lead['expected']:<9} агент={got:<9} бал={score if score is not None else '-':<4} {'✓' if ok else '✗'} {dt:.1f}с {err}")
        if i < len(leads):
            time.sleep(args.pause)

    total = len(rows)
    correct = sum(r["ok"] for r in rows)
    errors = sum(r["got"] == "error" for r in rows)
    avg = sum(r["sec"] for r in rows) / total
    confusion = Counter((r["expected"], r["got"]) for r in rows)

    lines = [
        "# Результати тестового прогону",
        "",
        f"Дата: {time.strftime('%Y-%m-%d %H:%M')}  ",
        f"Заявок: {total}  ",
        f"Збіг з ручною розміткою: **{correct}/{total}** ({correct / total:.0%})  ",
        f"Помилок виконання: {errors}  ",
        f"Середній час обробки однієї заявки: {avg:.1f} с",
        "",
        "## Матриця збігів",
        "",
        "Рядки: як розмітив я вручну. Стовпці: що вирішив агент.",
        "",
        "| | " + " | ".join(UA[l] for l in LABELS) + " |",
        "|---|" + "---|" * len(LABELS),
    ]
    for e in LABELS:
        lines.append(f"| **{UA[e]}** | " + " | ".join(str(confusion.get((e, g), 0) or "·") for g in LABELS) + " |")
    lines += ["", "## Кожна заявка", "", "| ID | Очікували | Агент | Бал | Час, с | |", "|---|---|---|---|---|---|"]
    for r in rows:
        lines.append(f"| {r['id']} | {UA.get(r['expected'], r['expected'])} | {UA.get(r['got'], r['got'])} | {r['score'] if r['score'] is not None else '-'} | {r['sec']:.1f} | {'✓' if r['ok'] else '✗ ' + r['err']} |")
    (HERE / "results.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"\nЗбіг: {correct}/{total} ({correct / total:.0%}). Звіт: eval/results.md")


if __name__ == "__main__":
    main()
