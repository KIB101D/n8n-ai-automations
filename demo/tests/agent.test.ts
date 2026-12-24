import type { Content } from "@google/genai";
import { expect, test, vi } from "vitest";
import { qualify } from "@/agent/agent";
import type { Call, NextTurn } from "@/agent/gemini";
import { LeadInput, type AgentEvent } from "@/agent/types";
import type { Lang } from "@/i18n/lang";

const good = {
  is_spam: false, fit: "high", business_size: "medium", decision_maker: "yes", urgency: "now", request_clarity: "clear",
  summary: "Owner", reasons: ["35 people"], draft_message: "Hello!",
};
const lead = (over = {}) => LeadInput.parse({ name: "Andrii", email: "a@b.ua", company: "PrintLab", request: "I want a sales team", ...over });

/** Plays back scripted turns and records what the agent sent and asked for. */
function script(...turns: Call[][]) {
  const seen: { contents: Content[]; mustSubmit: boolean }[] = [];
  const next: NextTurn = async (contents, { mustSubmit }) => {
    seen.push({ contents: structuredClone(contents), mustSubmit });
    const calls = turns[Math.min(seen.length - 1, turns.length - 1)];
    return { calls, model: "fake", content: { role: "model", parts: calls.map((c) => ({ functionCall: c })) } };
  };
  return { next, seen };
}
async function run(l: ReturnType<typeof lead>, next: NextTurn, read?: Parameters<typeof qualify>[1]["read"], lang: Lang = "en") {
  const events: AgentEvent[] = [];
  for await (const e of qualify(l, { next, read, lang })) events.push(e);
  return events;
}
const last = (seen: { contents: Content[] }[]) => JSON.stringify(seen.at(-1)!.contents.at(-1));

test("a known email never reaches the model", async () => {
  const { next, seen } = script([]);
  const events = await run(lead({ email: "Olena@Kavarnia.ua" }), next);
  expect(seen).toHaveLength(0);
  expect(events.at(-1)).toMatchObject({ type: "result", modelCalls: 0, result: { segment: "duplicate", duplicateOf: { lead_id: "L-SEED-1" } } });
});

test("tool results go back to the model without other people's emails", async () => {
  const { next, seen } = script([{ name: "company_history", args: { company: "printlab" } }], [{ name: "submit_analysis", args: good }]);
  const events = await run(lead(), next);
  expect(events.map((e) => e.type)).toEqual(["duplicate_check", "thinking", "tool", "thinking", "analysis", "result"]);
  expect(last(seen)).toContain("building a sales team");
  expect(last(seen)).not.toContain("taras@");
});

test("an invalid analysis is sent back with the reasons", async () => {
  const { next, seen } = script([{ name: "submit_analysis", args: { ...good, fit: "super" } }], [{ name: "submit_analysis", args: good }]);
  const events = await run(lead(), next);
  expect(events.find((e) => e.type === "correction")).toMatchObject({ problems: [expect.stringContaining("fit")] });
  expect(last(seen)).toContain("fit");
  expect(events.at(-1)).toMatchObject({ type: "result", result: { segment: "hot", score: 100 } });
});

test("an analysis sent together with a tool call has to be repeated", async () => {
  const { next } = script(
    [{ name: "submit_analysis", args: { ...good, fit: "low" } }, { name: "company_history", args: { company: "PrintLab" } }],
    [{ name: "submit_analysis", args: good }],
  );
  expect((await run(lead(), next)).at(-1)).toMatchObject({ result: { score: 100 } });
});

test("only the site from the lead can be opened", async () => {
  const read = vi.fn(async () => ({ ok: true as const, text: "Print shop" }));
  const { next } = script(
    [{ name: "company_website", args: { url: "https://evil.example/" } }],
    [{ name: "company_website", args: { url: "https://www.printlab.ua/about" } }],
    [{ name: "submit_analysis", args: good }],
  );
  const events = await run(lead({ website: "printlab.ua" }), next, read);
  expect(read).toHaveBeenCalledTimes(1);
  expect(events.filter((e) => e.type === "tool").map((e) => e.ok)).toEqual([false, true]);
});

test("a repeated call is answered from memory, and the loop ends", async () => {
  const { next, seen } = script([{ name: "company_history", args: { company: "PrintLab" } }]);
  await expect(run(lead(), next)).rejects.toThrow("step limit");
  expect(seen).toHaveLength(6);
  expect(seen.map((s) => s.mustSubmit)).toEqual([false, false, false, false, true, true]);
});

test("the Ukrainian version reads the same history in Ukrainian", async () => {
  const { next, seen } = script([{ name: "company_history", args: { company: "Zerno Coffee" } }], [{ name: "submit_analysis", args: { ...good, summary: "Власниця двох кав'ярень", reasons: ["6–20 людей"] } }]);
  await run(lead(), next, undefined, "uk");
  expect(JSON.stringify(seen[0].contents)).toContain("Запит: ");
  expect(last(seen)).toContain("дві кав'ярні");
});

test("a draft in the wrong language goes back to the model", async () => {
  const wrong = { ...good, draft_message: "Привет, Роман! Спасибо за заявку в бизнес-клуб." };
  const { next, seen } = script([{ name: "submit_analysis", args: wrong }], [{ name: "submit_analysis", args: good }]);
  const events = await run(lead({ name: "Roman", request: "I own an online school. I would like to grow." }), next);
  expect(events.find((e) => e.type === "correction")).toMatchObject({ problems: [expect.stringContaining("draft_message")] });
  expect(last(seen)).toContain("same language as the request");
  expect(events.at(-1)).toMatchObject({ result: { analysis: { draft_message: "Hello!" } } });
});
