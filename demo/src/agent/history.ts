import pastLeads from "@/data/past-leads.json";
import type { Lang } from "@/i18n/lang";
import type { PastLead, Segment } from "./types";

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[«»"“”„]/g, "")
    .replace(/[’ʼ`]/g, "'")
    .replace(/\s+/g, " ")
    .trim();

/** Stands in for the Google Sheet of the n8n version: same rows, read-only. */
const inLang = (l: (typeof pastLeads)[number], lang: Lang): PastLead => ({
  lead_id: l.lead_id,
  received_at: l.received_at,
  email: l.email,
  segment: l.segment as Segment,
  name: l.name[lang],
  company: l.company[lang],
  request: l.request[lang],
  status: l.status[lang],
});

export function findByEmail(email: string, lang: Lang): PastLead | undefined {
  const found = pastLeads.find((l) => l.email === email.trim().toLowerCase());
  return found && inLang(found, lang);
}

export function findByCompany(company: string, lang: Lang): PastLead[] {
  const key = normalize(company);
  if (!key) return [];
  return pastLeads.filter((l) => Object.values(l.company).some((name) => normalize(name) === key)).map((l) => inLang(l, lang));
}
