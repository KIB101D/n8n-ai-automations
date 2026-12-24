const list = (value: string | undefined) =>
  (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export const GEMINI = {
  model: process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite",
  /** Tried in order when the main model is overloaded or out of quota. */
  fallbackModels: list(process.env.GEMINI_FALLBACK_MODELS),
  temperature: 0.2,
  /** A healthy call takes a few seconds, so a hanging one is dropped early. Gemini accepts 10 s or more. */
  callTimeoutMs: 12_000,
  /** Pause before the last attempt, which goes back to the main model. */
  retryPauseMs: 1_000,
};

export const LIMITS = {
  /** Model turns per lead. The last two are reserved for the final answer and one correction. */
  maxSteps: 6,
  maxToolCalls: 4,
  runTimeoutMs: 50_000,
  siteTimeoutMs: 6_000,
  siteMaxBytes: 500_000,
  siteMaxChars: 3_000,
  siteMaxRedirects: 3,
  bodyMaxBytes: 8_000,
};
