/**
 * Runs the 18 hand-labelled leads from ../eval/test_leads.json through the same
 * agent the page uses, then writes ../eval/results-ts.md and src/data/eval.json.
 * The page shows whatever number comes out, so run it again after any change.
 *
 *   npm run eval            all leads
 *   npm run eval -- T08     one lead, report files stay untouched
 */
import { readFileSync, writeFileSync } from "node:fs";
import { qualify } from "../src/agent/agent";
import { GEMINI } from "../src/agent/config";
import { BusyError, geminiTurns } from "../src/agent/gemini";
import { LeadInput, type Segment } from "../src/agent/types";

const LABELS: Segment[] = ["hot", "warm", "cold", "spam", "duplicate"];
const UA: Record<string, string> = { hot: "гарячий", warm: "теплий", cold: "холодний", spam: "спам", duplicate: "дублікат", error: "помилка" };
const PAUSE_MS = Number(process.env.EVAL_PAUSE_MS ?? 8_000);
const file = (path: string) => new URL(path, import.meta.url);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("Немає GEMINI_API_KEY. Скопіюйте .env.example у .env.local і впишіть ключ.");
  process.exit(1);
}

type Row = { id: string; expected: string; got: string; score: number | null; sec: number; tools: string[]; models: string[]; error: string };
type Labelled = { id: string; expected: string; request: string };

const only = process.argv[2];
const all = JSON.parse(readFileSync(file("../../eval/test_leads.json"), "utf8")) as Labelled[];
const leads = only ? all.filter((l) => l.id === only) : all;
const next = geminiTurns(apiKey);

async function runOne(item: Labelled): Promise<Row> {
  const row: Row = { id: item.id, expected: item.expected, got: "error", score: null, sec: 0, tools: [], models: [], error: "" };
  for (let attempt = 0; attempt < 3; attempt++) {
    const started = performance.now();
    row.tools = [];
    try {
      for await (const e of qualify(LeadInput.parse(item), { next })) {
        if (e.type === "tool") row.tools.push(e.name);
        if (e.type === "analysis") row.models.push(e.model);
        if (e.type === "result") {
          row.got = e.result.segment;
          row.score = e.result.score;
        }
      }
      return { ...row, sec: (performance.now() - started) / 1000, error: "" };
    } catch (err) {
      row.error = err instanceof Error ? err.message.slice(0, 160) : String(err);
      // Only a full queue is worth waiting for; a wrong answer is not run again.
      if (!(err instanceof BusyError) || attempt === 2) return { ...row, sec: (performance.now() - started) / 1000 };
      console.log(`      ${item.id}: модель перевантажена, чекаю 60 с`);
      await sleep(60_000);
    }
  }
  return row;
}

const rows: Row[] = [];
for (const [i, item] of leads.entries()) {
  const r = await runOne(item);
  rows.push(r);
  const ok = r.got === r.expected ? "✓" : "✗";
  console.log(`[${i + 1}/${leads.length}] ${r.id} ${ok} очікували: ${UA[r.expected]}, агент: ${UA[r.got]}, бал: ${r.score ?? "-"}, ${r.sec.toFixed(1)} с ${r.tools.join(", ")} ${r.error}`);
  if (i < leads.length - 1 && r.got !== "duplicate") await sleep(PAUSE_MS);
}

const correct = rows.filter((r) => r.got === r.expected).length;
console.log(`\nЗбіг: ${correct}/${rows.length}`);
if (only) process.exit(0);

const avgSec = rows.reduce((s, r) => s + r.sec, 0) / rows.length;
const date = new Date().toISOString().slice(0, 10);
const models = [...new Set(rows.flatMap((r) => r.models))];
const count = (e: string, g: string) => rows.filter((r) => r.expected === e && r.got === g).length || "·";

const report = [
  "# Результати прогону версії на TypeScript",
  "",
  `Дата: ${date}  `,
  `Модель: ${models.join(", ") || GEMINI.model}  `,
  `Збіг з ручною розміткою: **${correct}/${rows.length}** (${Math.round((correct / rows.length) * 100)}%)  `,
  `Помилок виконання: ${rows.filter((r) => r.got === "error").length}  `,
  `Середній час обробки однієї заявки: ${avgSec.toFixed(1)} с`,
  "",
  "Ті самі 18 заявок, що й для версії на n8n: [results.md](results.md).",
  "",
  "## Матриця збігів",
  "",
  "Рядки: як розмітив я вручну. Стовпці: що вирішив агент.",
  "",
  `| | ${LABELS.map((l) => UA[l]).join(" | ")} |`,
  `|---|${"---|".repeat(LABELS.length)}`,
  ...LABELS.map((e) => `| **${UA[e]}** | ${LABELS.map((g) => count(e, g)).join(" | ")} |`),
  "",
  "## Кожна заявка",
  "",
  "| ID | Очікували | Агент | Бал | Час, с | Інструменти | |",
  "|---|---|---|---|---|---|---|",
  ...rows.map((r) => `| ${r.id} | ${UA[r.expected]} | ${UA[r.got]} | ${r.score ?? "-"} | ${r.sec.toFixed(1)} | ${r.tools.join(", ") || "-"} | ${r.got === r.expected ? "✓" : `✗ ${r.error}`} |`),
];
writeFileSync(file("../../eval/results-ts.md"), report.join("\n") + "\n");
writeFileSync(
  file("../src/data/eval.json"),
  JSON.stringify({ date, model: models.join(", "), correct, total: rows.length, avgSec: Number(avgSec.toFixed(1)) }, null, 2) + "\n",
);
console.log("Звіт: eval/results-ts.md, цифра для сторінки: demo/src/data/eval.json");
