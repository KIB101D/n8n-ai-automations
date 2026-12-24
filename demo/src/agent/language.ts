import type { Lang } from "@/i18n/lang";
import type { Analysis } from "./types";

const count = (text: string, letters: RegExp) => text.match(letters)?.length ?? 0;

/** Which alphabet most of the text uses, or null when there are no letters to judge by. */
function script(text: string): "cyrillic" | "latin" | null {
  const cyrillic = count(text, /\p{Script=Cyrillic}/gu);
  const latin = count(text, /\p{Script=Latin}/gu);
  if (cyrillic === latin) return null;
  return cyrillic > latin ? "cyrillic" : "latin";
}

const differs = (a: string | null, b: string | null) => a !== null && b !== null && a !== b;

/**
 * Fields written in the wrong language. The model sometimes picks it by the lead's
 * name or email, so the draft is compared with the text of the request itself.
 */
export function wrongLanguage(request: string, analysis: Analysis, lang: Lang): ("draft_message" | "summary")[] {
  const { draft_message: draft, summary, reasons, missing_info, company_notes } = analysis;
  // Letters that exist only in Ukrainian or only in Russian.
  const russianReply = /[іїєґ]/i.test(request) && /[ыэъё]/i.test(draft);
  const notes = [summary, ...reasons, ...missing_info, company_notes].join(" ");
  const wrong: ("draft_message" | "summary")[] = [];
  if (differs(script(request), script(draft)) || russianReply) wrong.push("draft_message");
  if (differs(lang === "uk" ? "cyrillic" : "latin", script(notes))) wrong.push("summary");
  return wrong;
}
