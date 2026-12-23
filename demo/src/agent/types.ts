import { z } from "zod";

export const TEAM_SIZES = ["Тільки я", "2–5", "6–20", "21–50", "50+"] as const;
export const REVENUES = ["До $50k", "$50k–$300k", "$300k–$1M", "$1M+", "Не хочу вказувати"] as const;

const short = (max: number) => z.string().trim().max(max).default("");

/** Everything a visitor can send. Length caps keep one request cheap. */
export const LeadInput = z.object({
  name: z.string().trim().min(1, "Вкажіть ім'я").max(80),
  email: z.string().trim().toLowerCase().max(120).pipe(z.email("Перевірте email")),
  company: short(120),
  website: short(200).transform((v) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v)),
  niche: short(120),
  team_size: z.enum(TEAM_SIZES).or(z.literal("")).default(""),
  revenue: z.enum(REVENUES).or(z.literal("")).default(""),
  request: z.string().trim().min(1, "Напишіть запит").max(1500, "Запит довший за 1500 символів"),
});
export type Lead = z.infer<typeof LeadInput>;

/** What the model must return. It describes the lead; it never decides the segment. */
export const Analysis = z.object({
  is_spam: z.boolean(),
  fit: z.enum(["high", "medium", "low"]),
  business_size: z.enum(["micro", "small", "medium", "large", "unknown"]),
  decision_maker: z.enum(["yes", "no", "unknown"]),
  urgency: z.enum(["now", "soon", "later", "unknown"]),
  request_clarity: z.enum(["clear", "vague"]),
  summary: z.string().min(1).max(600),
  reasons: z.array(z.string().max(300)).max(5),
  missing_info: z.array(z.string().max(300)).max(5).default([]),
  company_notes: z.string().max(600).default(""),
  draft_message: z.string().max(1200),
});
export type Analysis = z.infer<typeof Analysis>;

export type Segment = "hot" | "warm" | "cold" | "spam" | "duplicate";

export type ScorePart = {
  signal: "fit" | "business_size" | "decision_maker" | "urgency" | "request_clarity";
  value: string;
  points: number;
  max: number;
};

export type PastLead = {
  lead_id: string;
  received_at: string;
  name: string;
  email: string;
  company: string;
  request: string;
  segment: Segment;
  status: string;
};

export type Result = {
  segment: Segment;
  score: number | null;
  parts: ScorePart[];
  /** True when the "only an owner can be hot" rule lowered the segment. */
  capped: boolean;
  analysis: Analysis | null;
  duplicateOf: Pick<PastLead, "lead_id" | "received_at" | "request"> | null;
};

/** What the page shows while the agent works, one JSON object per line. */
export type AgentEvent =
  | { type: "duplicate_check"; found: boolean; ms: number }
  | { type: "thinking"; step: number }
  | { type: "tool"; name: "company_history" | "company_website"; input: string; ok: boolean; note: string; ms: number }
  | { type: "correction"; problems: string[] }
  | { type: "analysis"; model: string; ms: number }
  | { type: "result"; result: Result; ms: number; modelCalls: number }
  | { type: "error"; message: string };
