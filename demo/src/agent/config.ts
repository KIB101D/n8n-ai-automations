const list = (value: string | undefined) =>
  (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export const CLUB = {
  name: "Бізнес-клуб",
  offer:
    "Членство для власників бізнесу: мастермайнди, розбори кейсів, консультації з масштабування, найму, продажів і процесів, офлайн-зустрічі підприємців.",
};

export const GEMINI = {
  model: process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite",
  /** Tried in order when the main model is overloaded or out of quota. */
  fallbackModels: list(process.env.GEMINI_FALLBACK_MODELS),
  temperature: 0.2,
  callTimeoutMs: 20_000,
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
