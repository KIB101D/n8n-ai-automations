import { HOT_FROM, WARM_FROM } from "@/agent/score";
import type { Result } from "@/agent/types";
import type { Dictionary } from "@/i18n/dictionary";

/** The score as a ruler: each signal adds its own length until a threshold is crossed. */
export function Tally({ result, dict }: { result: Result; dict: Dictionary }) {
  const t = dict.score;
  const { segment, score, parts, capped } = result;
  if (!parts.length || score === null) return null;
  return (
    <section className="tally" data-segment={segment}>
      <header>
        <h2>{dict.segment[segment]}</h2>
        <p><b>{score}</b> {t.outOf}</p>
      </header>

      <div className="ruler" aria-hidden="true">
        <div className="bar">
          {parts.map((p, i) => p.points > 0 && <i key={p.signal} style={{ width: `${p.points}%`, "--i": i } as React.CSSProperties} />)}
        </div>
        <span style={{ left: `${WARM_FROM}%` }}>{WARM_FROM}, {t.warm}</span>
        <span style={{ left: `${HOT_FROM}%` }}>{HOT_FROM}, {t.hot}</span>
      </div>

      <table>
        <caption className="sr">{t.caption}</caption>
        <tbody>
          {parts.map((p) => (
            <tr key={p.signal}>
              <th scope="row">{t.signals[p.signal].name}</th>
              <td>{t.signals[p.signal].values[p.value]}</td>
              <td className="num">{p.points} <span>{t.of} {p.max}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      {capped && <p className="rule">{t.capped}</p>}
    </section>
  );
}
