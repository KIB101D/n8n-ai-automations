import type { FunctionDeclaration } from "@google/genai";
import { z } from "zod";
import type { Lang } from "@/i18n/lang";
import { findByCompany } from "./history";
import { AGENT_TEXTS } from "./prompt";
import { Analysis, type Lead, type ToolNote } from "./types";
import type { readWebsite } from "./website";

/** Gemini reads a subset of JSON Schema, so keywords outside it are dropped; Zod still enforces them on the answer. */
const DROPPED = new Set(["$schema", "additionalProperties", "default", "minLength", "maxLength"]);
const strip = (node: unknown): unknown => {
  if (Array.isArray(node)) return node.map(strip);
  if (!node || typeof node !== "object") return node;
  return Object.fromEntries(Object.entries(node).filter(([k]) => !DROPPED.has(k)).map(([k, v]) => [k, strip(v)]));
};
const toSchema = (schema: z.ZodType) => strip(z.toJSONSchema(schema, { io: "input" }));

export const SUBMIT = "submit_analysis";

export function declarations(lang: Lang): FunctionDeclaration[] {
  const d = AGENT_TEXTS[lang].tools;
  return [
    { name: "company_history", description: d.history, parametersJsonSchema: toSchema(z.object({ company: z.string().describe(d.company) })) },
    { name: "company_website", description: d.website, parametersJsonSchema: toSchema(z.object({ url: z.string().describe(d.url) })) },
    { name: SUBMIT, description: d.submit, parametersJsonSchema: toSchema(Analysis) },
  ];
}

export type ToolOutcome = { input: string; ok: boolean; note: ToolNote; response: Record<string, unknown> };

const text = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 200) : "");
const host = (raw: string) => {
  try {
    return new URL(raw).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

type Context = { lead: Lead; lang: Lang; signal?: AbortSignal; read: typeof readWebsite };

export async function runTool(
  name: "company_history" | "company_website",
  args: Record<string, unknown>,
  { lead, lang, signal, read }: Context,
): Promise<ToolOutcome> {
  if (name === "company_history") {
    const company = text(args.company);
    const found = findByCompany(company, lang);
    return {
      input: company,
      ok: true,
      note: { code: "history", count: found.length },
      // Emails of other people stay on the server.
      response: { leads: found.map(({ received_at, name, request, segment, status }) => ({ received_at, name, request, segment, status })) },
    };
  }

  const url = text(args.url);
  // The model picks the argument, so hold it to the site the visitor gave.
  if (!lead.website || host(url) !== host(lead.website)) {
    return { input: url, ok: false, note: { code: "other_site" }, response: { error: AGENT_TEXTS[lang].replies.otherSite } };
  }
  const site = await read(url, signal);
  return site.ok
    ? { input: url, ok: true, note: { code: "site", chars: site.text.length }, response: { text: site.text } }
    : { input: url, ok: false, note: { code: "site_failed", problem: site.problem }, response: { error: AGENT_TEXTS[lang].site[site.problem] } };
}
