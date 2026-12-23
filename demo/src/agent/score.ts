import type { Analysis, ScorePart, Segment } from "./types";

/** Same table as in the n8n workflow, so both versions judge a lead by the same bar. */
const WEIGHTS = {
  fit: { high: 35, medium: 20, low: 0 },
  business_size: { micro: 5, small: 15, medium: 25, large: 25, unknown: 5 },
  decision_maker: { yes: 15, unknown: 5, no: 0 },
  urgency: { now: 15, soon: 10, later: 3, unknown: 5 },
  request_clarity: { clear: 10, vague: 3 },
} as const satisfies { [K in ScorePart["signal"]]: Record<Analysis[K], number> };

export const HOT_FROM = 70;
export const WARM_FROM = 45;

export function scoreLead(a: Analysis): { segment: Segment; score: number; parts: ScorePart[]; capped: boolean } {
  if (a.is_spam) return { segment: "spam", score: 0, parts: [], capped: false };

  const parts = (Object.keys(WEIGHTS) as ScorePart["signal"][]).map((signal) => {
    const table: Record<string, number> = WEIGHTS[signal];
    return { signal, value: a[signal], points: table[a[signal]], max: Math.max(...Object.values(table)) };
  });
  const score = parts.reduce((sum, p) => sum + p.points, 0);
  const byScore: Segment = score >= HOT_FROM ? "hot" : score >= WARM_FROM ? "warm" : "cold";

  // Membership is sold to the owner: if someone else writes, the lead is warm at most.
  const capped = byScore === "hot" && a.decision_maker === "no";
  return { segment: capped ? "warm" : byScore, score, parts, capped };
}
