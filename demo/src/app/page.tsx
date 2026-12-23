import { Demo } from "@/components/demo";
import evaluation from "@/data/eval.json";

const REPO = "https://github.com/KIB101D/n8n-ai-automations";

export default function Page() {
  const measured = evaluation.total > 0;
  return (
    <main>
      <header className="intro">
        <h1>Подивіться, як <span className="nowrap">AI-агент</span> розбирає заявку</h1>
        <p>
          Уявіть бізнес-клуб, куди щодня пишуть власники, студенти й спамери. Агент сам вирішує, що перевірити,
          а бал рахує звичайний код за відкритою таблицею, тож видно, звідки взялася кожна цифра.
        </p>
      </header>

      <Demo />

      <footer className="about">
        <section>
          <h2>Чи можна йому вірити</h2>
          {measured ? (
            <p>
              Я вручну розмітив 18 заявок і прогнав їх через цього агента: <b>{evaluation.correct} із {evaluation.total}</b> рішень
              збіглися, у середньому {String(evaluation.avgSec).replace(".", ",")} с на заявку.{" "}
              <a href={`${REPO}/blob/main/eval/results-ts.md`}>Повний звіт із помилками</a>
            </p>
          ) : (
            <p>
              Я вручну розмітив 18 заявок і прогнав їх через версію цього агента на n8n: <b>17 із 18</b> рішень збіглися.{" "}
              <a href={`${REPO}/blob/main/eval/results.md`}>Повний звіт із помилкою</a>
            </p>
          )}
        </section>
        <section>
          <h2>Як це влаштовано</h2>
          <p>
            Gemini сам обирає між двома інструментами: історією компанії та її сайтом. Код перевіряє відповідь за схемою і
            просить виправити, якщо щось не так. <a href={`${REPO}/tree/main/demo`}>Код цього демо</a> та{" "}
            <a href={REPO}>робоча версія на n8n</a> з Telegram і таблицею.
          </p>
        </section>
        <section>
          <h2>Хто зробив</h2>
          <p>
            Климентій Бойко, full-stack розробник. <a href="https://klymentii-portfolio.vercel.app/">Портфоліо</a>,{" "}
            <a href="https://github.com/KIB101D">GitHub</a>
          </p>
        </section>
      </footer>
    </main>
  );
}
