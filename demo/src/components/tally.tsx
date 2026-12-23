import { HOT_FROM, WARM_FROM } from "@/agent/score";
import type { Result, ScorePart, Segment } from "@/agent/types";

export const SEGMENT: Record<Segment, string> = {
  hot: "Гарячий лід",
  warm: "Теплий лід",
  cold: "Холодний лід",
  spam: "Спам",
  duplicate: "Повторна заявка",
};

const SIGNAL: Record<ScorePart["signal"], { name: string; values: Record<string, string> }> = {
  fit: { name: "Чи це клієнт клубу", values: { high: "так, точно в тему", medium: "частково", low: "ні" } },
  business_size: { name: "Розмір бізнесу", values: { micro: "мікро", small: "малий", medium: "середній", large: "великий", unknown: "невідомо" } },
  decision_maker: { name: "Чи пише власник", values: { yes: "так", no: "ні", unknown: "незрозуміло" } },
  urgency: { name: "Коли готовий почати", values: { now: "цього місяця", soon: "за 1–3 місяці", later: "колись", unknown: "невідомо" } },
  request_clarity: { name: "Чіткість запиту", values: { clear: "є конкретна ціль", vague: "загальні слова" } },
};

/** The score as a ruler: each signal adds its own length until a threshold is crossed. */
export function Tally({ result }: { result: Result }) {
  const { segment, score, parts, capped } = result;
  if (!parts.length || score === null) return null;
  return (
    <section className="tally" data-segment={segment}>
      <header>
        <h2>{SEGMENT[segment]}</h2>
        <p><b>{score}</b> зі 100</p>
      </header>

      <div className="ruler" aria-hidden="true">
        <div className="bar">
          {parts.map((p, i) => p.points > 0 && <i key={p.signal} style={{ width: `${p.points}%`, "--i": i } as React.CSSProperties} />)}
        </div>
        <span style={{ left: `${WARM_FROM}%` }}>{WARM_FROM}, теплий</span>
        <span style={{ left: `${HOT_FROM}%` }}>{HOT_FROM}, гарячий</span>
      </div>

      <table>
        <caption className="sr">Як склався бал</caption>
        <tbody>
          {parts.map((p) => (
            <tr key={p.signal}>
              <th scope="row">{SIGNAL[p.signal].name}</th>
              <td>{SIGNAL[p.signal].values[p.value]}</td>
              <td className="num">{p.points} <span>із {p.max}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      {capped && <p className="rule">За балом лід гарячий, але пише не власник. Членство продають власнику, тому правило в коді лишає його теплим.</p>}
    </section>
  );
}
