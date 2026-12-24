/**
 * Runs the 18 hand-labelled leads through the same agent the page uses, then
 * writes a report and the number the page shows. Run it again after any change.
 *
 *   npm run eval              English leads
 *   npm run eval:uk           Ukrainian leads
 *   npm run eval -- T08       one lead, the report files stay untouched
 */
import { readFileSync, writeFileSync } from "node:fs";
import { qualify } from "../src/agent/agent";
import { GEMINI } from "../src/agent/config";
import { BusyError, geminiTurns } from "../src/agent/gemini";
import { LeadInput, type Segment } from "../src/agent/types";
import type { Lang } from "../src/i18n/lang";

const LABELS: Segment[] = ["hot", "warm", "cold", "spam", "duplicate"];
const FILES: Record<Lang, { leads: string; report: string; page: string; title: string }> = {
  en: { leads: "test_leads.en.json", report: "results-ts.en.md", page: "eval.en.json", title: "English leads" },
  uk: { leads: "test_leads.json", report: "results-ts.md", page: "eval.json", title: "Ukrainian leads" },
};
const PAUSE_MS = Number(process.env.EVAL_PAUSE_MS ?? 8_000);
const file = (path: string) => new URL(path, import.meta.url);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("GEMINI_API_KEY is missing. Copy .env.example to .env.local and put the key there.");
  process.exit(1);
}

type Row = { id: string; expected: string; got: string; score: number | null; sec: number; tools: string[]; models: string[]; error: string };
type Labelled = { id: string; expected: string; request: string };

const args = process.argv.slice(2);
const lang: Lang = args.includes("uk") ? "uk" : "en";
const only = args.find((a) => /^T\d+$/.test(a));
const files = FILES[lang];
const all = JSON.parse(readFileSync(file(`../../eval/${files.leads}`), "utf8")) as Labelled[];
const leads = only ? all.filter((l) => l.id === only) : all;
const next = geminiTurns(apiKey, lang);

async function runOne(item: Labelled): Promise<Row> {
  const row: Row = { id: item.id, expected: item.expected, got: "error", score: null, sec: 0, tools: [], models: [], error: "" };
  for (let attempt = 0; attempt < 3; attempt++) {
    const started = performance.now();
    row.tools = [];
    try {
      for await (const e of qualify(LeadInput.parse(item), { next, lang })) {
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
      console.log(`      ${item.id}: the model is overloaded, waiting 60 s`);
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
  console.log(`[${i + 1}/${leads.length}] ${r.id} ${ok} expected: ${r.expected}, agent: ${r.got}, score: ${r.score ?? "-"}, ${r.sec.toFixed(1)} s ${r.tools.join(", ")} ${r.error}`);
  if (i < leads.length - 1 && r.got !== "duplicate") await sleep(PAUSE_MS);
}

const correct = rows.filter((r) => r.got === r.expected).length;
console.log(`\nMatch: ${correct}/${rows.length} (${files.title})`);
if (only) process.exit(0);

const avgSec = rows.reduce((s, r) => s + r.sec, 0) / rows.length;
const date = new Date().toISOString().slice(0, 10);
const models = [...new Set(rows.flatMap((r) => r.models))];
const count = (e: string, g: string) => rows.filter((r) => r.expected === e && r.got === g).length || "·";

const report = [
  `# Evaluation of the TypeScript version: ${files.title}`,
  "",
  `Date: ${date}  `,
  `Model: ${models.join(", ") || GEMINI.model}  `,
  `Match with manual labels: **${correct}/${rows.length}** (${Math.round((correct / rows.length) * 100)}%)  `,
  `Failed runs: ${rows.filter((r) => r.got === "error").length}  `,
  `Average time per lead: ${avgSec.toFixed(1)} s`,
  "",
  `Leads: [${files.leads}](${files.leads}). Report of the n8n version: [results.md](results.md).`,
  "",
  "## Confusion matrix",
  "",
  "Rows: how I labelled the lead by hand. Columns: what the agent decided.",
  "",
  `| | ${LABELS.join(" | ")} |`,
  `|---|${"---|".repeat(LABELS.length)}`,
  ...LABELS.map((e) => `| **${e}** | ${LABELS.map((g) => count(e, g)).join(" | ")} |`),
  "",
  "## Every lead",
  "",
  "| ID | Expected | Agent | Score | Time, s | Tools | |",
  "|---|---|---|---|---|---|---|",
  ...rows.map((r) => `| ${r.id} | ${r.expected} | ${r.got} | ${r.score ?? "-"} | ${r.sec.toFixed(1)} | ${r.tools.join(", ") || "-"} | ${r.got === r.expected ? "✓" : `✗ ${r.error}`} |`),
];
writeFileSync(file(`../../eval/${files.report}`), report.join("\n") + "\n");
writeFileSync(
  file(`../src/data/${files.page}`),
  JSON.stringify({ date, model: models.join(", "), correct, total: rows.length, avgSec: Number(avgSec.toFixed(1)) }, null, 2) + "\n",
);
console.log(`Report: eval/${files.report}. Number for the page: demo/src/data/${files.page}`);
