import evaluationEn from "@/data/eval.en.json";
import evaluationUk from "@/data/eval.json";
import { DICTIONARIES } from "@/i18n/dictionary";
import { PATHS, type Lang } from "@/i18n/lang";
import { Demo } from "./demo";

const REPO = "https://github.com/KIB101D/n8n-ai-automations";
const EVALUATION = {
  en: { ...evaluationEn, report: "eval/results-ts.en.md" },
  uk: { ...evaluationUk, report: "eval/results-ts.md" },
};

export function Home({ lang }: { lang: Lang }) {
  const t = DICTIONARIES[lang];
  const { correct, total, avgSec, report } = EVALUATION[lang];
  const other: Lang = lang === "en" ? "uk" : "en";
  return (
    <main>
      <nav className="lang">
        {/* A plain link: the two languages have separate root layouts. */}
        <a href={PATHS[other]} hrefLang={other} lang={other}>{t.switchTo}</a>
      </nav>
      <header className="intro">
        <h1>
          {t.intro.before} <span className="nowrap">{t.intro.agent}</span> {t.intro.after}
        </h1>
        <p>{t.intro.text}</p>
      </header>

      <Demo lang={lang} />

      <footer className="about">
        <section>
          <h2>{t.about.trust}</h2>
          {total > 0 ? (
            <p>
              {t.about.measured} <b>{correct} {t.about.outOf} {total}</b> {t.about.measuredAfter(avgSec)}{" "}
              <a href={`${REPO}/blob/main/${report}`}>{t.about.report}</a>
            </p>
          ) : (
            <p>
              {t.about.n8n} <b>17 {t.about.outOf} 18</b> {t.about.n8nAfter}{" "}
              <a href={`${REPO}/blob/main/eval/results.md`}>{t.about.report}</a>
            </p>
          )}
        </section>
        <section>
          <h2>{t.about.how}</h2>
          <p>
            {t.about.howText} <a href={`${REPO}/tree/main/demo`}>{t.about.demoCode}</a> {t.about.and}{" "}
            <a href={REPO}>{t.about.n8nCode}</a> {t.about.n8nCodeAfter}
          </p>
        </section>
        <section>
          <h2>{t.about.who}</h2>
          <p>
            {t.about.whoText} <a href="https://klymentii-portfolio.vercel.app/">{t.about.portfolio}</a>,{" "}
            <a href="https://github.com/KIB101D">GitHub</a>
          </p>
        </section>
      </footer>
    </main>
  );
}
