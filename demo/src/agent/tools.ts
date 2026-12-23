import type { FunctionDeclaration } from "@google/genai";
import { z } from "zod";
import { findByCompany } from "./history";
import { Analysis, type Lead } from "./types";
import { readWebsite } from "./website";

/** Gemini reads a subset of JSON Schema, so keywords outside it are dropped; Zod still enforces them on the answer. */
const DROPPED = new Set(["$schema", "additionalProperties", "default", "minLength", "maxLength"]);
const strip = (node: unknown): unknown => {
  if (Array.isArray(node)) return node.map(strip);
  if (!node || typeof node !== "object") return node;
  return Object.fromEntries(Object.entries(node).filter(([k]) => !DROPPED.has(k)).map(([k, v]) => [k, strip(v)]));
};
const toSchema = (schema: z.ZodType) => strip(z.toJSONSchema(schema, { io: "input" }));

export const SUBMIT = "submit_analysis";

export const DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "company_history",
    description: "Знаходить попередні заявки від компанії з такою ж назвою в таблиці лідів.",
    parametersJsonSchema: toSchema(z.object({ company: z.string().describe("Назва компанії точно як у заявці") })),
  },
  {
    name: "company_website",
    description: "Читає текст сайту компанії, щоб зрозуміти, чим вона займається. Відкриває лише сайт із заявки.",
    parametersJsonSchema: toSchema(z.object({ url: z.string().describe("Повна адреса сайту компанії з https://") })),
  },
  {
    name: SUBMIT,
    description: "Передає остаточний аналіз заявки.",
    parametersJsonSchema: toSchema(Analysis),
  },
];

export type ToolOutcome = { input: string; ok: boolean; note: string; response: Record<string, unknown> };

const text = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 200) : "");
const host = (raw: string) => {
  try {
    return new URL(raw).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

export async function runTool(
  name: "company_history" | "company_website",
  args: Record<string, unknown>,
  lead: Lead,
  signal?: AbortSignal,
  read = readWebsite,
): Promise<ToolOutcome> {
  if (name === "company_history") {
    const company = text(args.company);
    const found = findByCompany(company);
    return {
      input: company,
      ok: true,
      note: found.length ? `Знайдено попередніх заявок: ${found.length}` : "Ця компанія ще не писала",
      // Emails of other people stay on the server.
      response: { leads: found.map(({ received_at, name, request, segment, status }) => ({ received_at, name, request, segment, status })) },
    };
  }

  const url = text(args.url);
  // The model picks the argument, so hold it to the site the visitor gave.
  if (!lead.website || host(url) !== host(lead.website)) {
    const note = "Можна відкрити лише сайт із заявки";
    return { input: url, ok: false, note, response: { error: note } };
  }
  const site = await read(url, signal);
  return site.ok
    ? { input: url, ok: true, note: `Прочитано символів: ${site.text.length}`, response: { text: site.text } }
    : { input: url, ok: false, note: `Не вийшло: ${site.reason}`, response: { error: site.reason } };
}
