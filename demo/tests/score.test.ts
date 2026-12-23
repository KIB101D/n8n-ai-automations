import { expect, test } from "vitest";
import { scoreLead } from "@/agent/score";
import type { Analysis } from "@/agent/types";

const base: Analysis = {
  is_spam: false, fit: "high", business_size: "medium", decision_maker: "yes", urgency: "now", request_clarity: "clear",
  summary: "x", reasons: [], missing_info: [], company_notes: "", draft_message: "",
};

test("the best lead gets exactly 100", () => {
  const r = scoreLead(base);
  expect([r.score, r.segment]).toEqual([100, "hot"]);
  expect(r.parts.reduce((s, p) => s + p.max, 0)).toBe(100);
});

test("thresholds are inclusive", () => {
  // 35 + 5 + 15 + 5 + 10 = 70
  expect(scoreLead({ ...base, business_size: "micro", urgency: "unknown" })).toMatchObject({ score: 70, segment: "hot" });
  // 20 + 5 + 15 + 3 + 3 = 46, 20 + 5 + 5 + 3 + 3 = 36
  expect(scoreLead({ ...base, fit: "medium", business_size: "micro", urgency: "later", request_clarity: "vague" })).toMatchObject({ score: 46, segment: "warm" });
  expect(scoreLead({ ...base, fit: "medium", business_size: "micro", decision_maker: "unknown", urgency: "later", request_clarity: "vague" }).segment).toBe("cold");
});

test("a non-owner is warm at most, and the score stays visible", () => {
  expect(scoreLead({ ...base, decision_maker: "no" })).toMatchObject({ score: 85, segment: "warm", capped: true });
});

test("spam is zero whatever the other signals say", () => {
  expect(scoreLead({ ...base, is_spam: true })).toMatchObject({ score: 0, segment: "spam", parts: [] });
});
