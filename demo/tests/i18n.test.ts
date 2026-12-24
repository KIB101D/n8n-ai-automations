import { expect, test } from "vitest";
import leadsUk from "../../eval/test_leads.json";
import leadsEn from "../../eval/test_leads.en.json";
import { declarations } from "@/agent/tools";
import { LeadInput } from "@/agent/types";
import { EXAMPLES } from "@/data/examples";
import { DICTIONARIES, errorText } from "@/i18n/dictionary";

const CYRILLIC = /[\u0400-\u04ff]/;

test("the English page and prompts have no Ukrainian left in them", () => {
  const { switchTo, ...en } = DICTIONARIES.en;
  expect(switchTo).toMatch(CYRILLIC);
  expect(JSON.stringify([en, EXAMPLES.en, declarations("en"), leadsEn])).not.toMatch(CYRILLIC);
});

test("both languages have the same examples and the same labelled leads", () => {
  expect(EXAMPLES.en.map((e) => [e.id, e.lead.email])).toEqual(EXAMPLES.uk.map((e) => [e.id, e.lead.email]));
  expect(leadsEn.map((l) => [l.id, l.expected, l.email])).toEqual(leadsUk.map((l) => [l.id, l.expected, l.email]));
});

test("every example and test lead passes the form validation", () => {
  for (const lead of [...EXAMPLES.en, ...EXAMPLES.uk].map((e) => e.lead)) expect(LeadInput.safeParse(lead).success).toBe(true);
  for (const lead of [...leadsEn, ...leadsUk]) expect(LeadInput.safeParse(lead).success).toBe(true);
});

test("validation codes and API codes all have a sentence", () => {
  const bad = LeadInput.safeParse({ name: "", email: "x", request: "" });
  const codes = bad.success ? [] : bad.error.issues.map((i) => i.message);
  expect(codes).toEqual(["name_required", "email_invalid", "request_required"]);
  for (const t of Object.values(DICTIONARIES)) {
    for (const code of codes) expect(errorText(t, code)).not.toBe(t.errors.invalid);
    expect(errorText(t, "rate_limited", 7)).toContain("7");
    expect(errorText(t, "something new")).toBe(t.errors.invalid);
  }
});

test("Ukrainian numbers agree with their nouns", () => {
  expect([1, 3, 73, 85, 100].map(DICTIONARIES.uk.card.points)).toEqual(["1 бал", "3 бали", "73 бали", "85 балів", "100 балів"]);
});
