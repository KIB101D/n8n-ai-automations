export const LANGS = ["en", "uk"] as const;
export type Lang = (typeof LANGS)[number];

export const PATHS: Record<Lang, string> = { en: "/", uk: "/uk" };
