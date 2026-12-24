import "@fontsource-variable/golos-text";
import type { Metadata } from "next";
import "@/app/globals.css";
import { DICTIONARIES } from "@/i18n/dictionary";
import { PATHS, type Lang } from "@/i18n/lang";

/** Vercel sets the production domain itself; absolute addresses are needed for hreflang. */
const SITE = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "localhost:3000"}`;

export function pageMetadata(lang: Lang): Metadata {
  const { title, description } = DICTIONARIES[lang].meta;
  return {
    metadataBase: new URL(SITE),
    title,
    description,
    alternates: { canonical: PATHS[lang], languages: { en: PATHS.en, uk: PATHS.uk, "x-default": PATHS.en } },
    openGraph: { title, description, type: "website", locale: lang === "uk" ? "uk_UA" : "en_GB" },
  };
}

/** Root layout shared by both languages, so that <html lang> is right in the first byte. */
export function Shell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <html lang={lang}>
      <body>{children}</body>
    </html>
  );
}
