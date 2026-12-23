import pastLeads from "@/data/past-leads.json";
import type { PastLead } from "./types";

/** Stands in for the Google Sheet of the n8n version: same rows, read-only. */
const LEADS = pastLeads as PastLead[];

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[«»"“”„]/g, "")
    .replace(/[’ʼ`]/g, "'")
    .replace(/\s+/g, " ")
    .trim();

export const findByEmail = (email: string) => LEADS.find((l) => l.email === email.trim().toLowerCase());

export const findByCompany = (company: string) => {
  const key = normalize(company);
  return key ? LEADS.filter((l) => normalize(l.company) === key) : [];
};
