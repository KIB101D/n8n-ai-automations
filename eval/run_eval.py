"""Evaluation of the lead qualification agent.

Sends the leads from test_leads.json to the workflow webhook with eval=true
(the workflow answers with the result and writes nothing to the sheet or
Telegram), compares the agent's segment with the manual label and saves a
report to results.md.

Usage:  python3 eval/run_eval.py [--url http://localhost:5678/webhook/lead]
Needs only Python 3.8+, no third-party packages.
"""
import argparse
import json
import time
import urllib.request
from collections import Counter
from pathlib import Path

HERE = Path(__file__).parent
LABELS = ["hot", "warm", "cold", "spam", "duplicate"]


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
    ap.add_argument("--pause", type=float, default=4.0, help="pause between leads, to stay within the free Gemini limits")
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
        print(f"[{i:02}/{len(leads)}] {lead['id']} expected={lead['expected']:<9} agent={got:<9} score={score if score is not None else '-':<4} {'✓' if ok else '✗'} {dt:.1f}s {err}")
        if i < len(leads):
            time.sleep(args.pause)

    total = len(rows)
    correct = sum(r["ok"] for r in rows)
    errors = sum(r["got"] == "error" for r in rows)
    avg = sum(r["sec"] for r in rows) / total
    confusion = Counter((r["expected"], r["got"]) for r in rows)

    lines = [
        "# Evaluation results",
        "",
        f"Date: {time.strftime('%Y-%m-%d %H:%M')}  ",
        f"Leads: {total}  ",
        f"Match with manual labels: **{correct}/{total}** ({correct / total:.0%})  ",
        f"Failed runs: {errors}  ",
        f"Average time per lead: {avg:.1f} s",
        "",
        "## Confusion matrix",
        "",
        "Rows: how I labelled the lead by hand. Columns: what the agent decided.",
        "",
        "| | " + " | ".join(LABELS) + " |",
        "|---|" + "---|" * len(LABELS),
    ]
    for e in LABELS:
        lines.append(f"| **{e}** | " + " | ".join(str(confusion.get((e, g), 0) or "·") for g in LABELS) + " |")
    lines += ["", "## Every lead", "", "| ID | Expected | Agent | Score | Time, s | |", "|---|---|---|---|---|---|"]
    for r in rows:
        lines.append(f"| {r['id']} | {r['expected']} | {r['got']} | {r['score'] if r['score'] is not None else '-'} | {r['sec']:.1f} | {'✓' if r['ok'] else '✗ ' + r['err']} |")
    (HERE / "results.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"\nMatch: {correct}/{total} ({correct / total:.0%}). Report: eval/results.md")


if __name__ == "__main__":
    main()
