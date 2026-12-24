import type { ScorePart, Segment, SiteProblem, ToolNote } from "@/agent/types";
import { en } from "./en";
import type { Lang } from "./lang";
import { uk } from "./uk";

type Texts<K extends string> = Record<K, string>;

export type Dictionary = {
  locale: string;
  meta: Texts<"title" | "description">;
  /** Name of the other language, written in that language. */
  switchTo: string;
  intro: Texts<"before" | "agent" | "after" | "text">;
  form: Texts<
    "examples" | "request" | "placeholder" | "name" | "email" | "company" | "niche" | "website" | "team" | "revenue" | "empty" | "submit" | "running" | "hint"
  >;
  trace: Texts<
    "placeholder" | "instant" | "duplicateCheck" | "known" | "fresh" | "corrected" | "analysed" | "scored" | "scoredNote" | "opening" | "thinking"
  > & {
    seconds: (s: number) => string;
    tools: Texts<"company_history" | "company_website">;
    note: (note: ToolNote, problem: (p: SiteProblem) => string) => string;
    fields: (names: string) => string;
  };
  site: Texts<SiteProblem>;
  segment: Texts<Segment>;
  score: Texts<"outOf" | "warm" | "hot" | "caption" | "of" | "capped"> & {
    signals: Record<ScorePart["signal"], { name: string; values: Record<string, string> }>;
  };
  card: Texts<"title" | "why" | "found" | "clarify" | "draft" | "send" | "edit" | "done" | "quietTitle" | "quiet" | "repeatNote"> & {
    points: (n: number) => string;
    sent: (email: string) => string;
    repeat: (date: string, request: string) => string;
  };
  result: { raw: string; total: (seconds: number, calls: number) => string };
  errors: Texts<
    | "name_required" | "email_invalid" | "request_required" | "request_too_long" | "too_large" | "invalid" | "no_key"
    | "busy" | "failed" | "dropped" | "offline" | "retry"
  > & { rate_limited: (minutes: number) => string };
  about: Texts<
    | "trust" | "measured" | "n8n" | "n8nAfter" | "outOf" | "report" | "how" | "howText" | "demoCode" | "and" | "n8nCode"
    | "n8nCodeAfter" | "who" | "whoText" | "portfolio"
  > & { measuredAfter: (seconds: number) => string };
};

export const DICTIONARIES: Record<Lang, Dictionary> = { en, uk };

/** Turns an API or stream error code into a sentence; unknown codes fall back to a general one. */
export function errorText(t: Dictionary, code: string | undefined, minutes = 1): string {
  if (code === "rate_limited") return t.errors.rate_limited(minutes);
  const text = code ? (t.errors as Record<string, unknown>)[code] : undefined;
  return typeof text === "string" ? text : t.errors.invalid;
}
