import type { AgentEvent } from "@/agent/types";
import type { Dictionary } from "@/i18n/dictionary";

type Row = { who: "agent" | "code"; title: string; note?: string; time?: string; bad?: boolean };

function toRow(e: AgentEvent, dict: Dictionary): Row | null {
  const t = dict.trace;
  const time = (ms: number) => (ms < 100 ? t.instant : t.seconds(ms / 1000));
  switch (e.type) {
    case "duplicate_check":
      return { who: "code", title: t.duplicateCheck, note: e.found ? t.known : t.fresh, time: time(e.ms) };
    case "tool": {
      const note = t.note(e.note, (p) => dict.site[p]);
      return { who: "agent", title: t.tools[e.name], note: e.input ? `${e.input}. ${note}` : note, time: time(e.ms), bad: !e.ok };
    }
    case "correction":
      return { who: "code", title: t.corrected, note: t.fields(e.problems.map((p) => p.split(":")[0]).join(", ")), bad: true };
    case "analysis":
      return { who: "agent", title: t.analysed, note: e.model, time: time(e.ms) };
    case "result":
      return e.result.parts.length ? { who: "code", title: t.scored, note: t.scoredNote } : null;
    default:
      return null;
  }
}

export function Trace({ events, running, dict }: { events: AgentEvent[]; running: boolean; dict: Dictionary }) {
  const rows = events.map((e) => toRow(e, dict)).filter((r) => r !== null);
  const waiting = running && events.at(-1)?.type !== "result";
  return (
    <ol className="trace" aria-live="polite">
      {rows.map((r, i) => (
        <li key={i} data-who={r.who} data-bad={r.bad || undefined}>
          <div>
            <strong>{r.title}</strong>
            {r.note && <span>{r.note}</span>}
          </div>
          {r.time && <time>{r.time}</time>}
        </li>
      ))}
      {waiting && (
        <li className="waiting" data-who="agent">
          <div>
            <strong>{events.length < 2 ? dict.trace.opening : dict.trace.thinking}</strong>
          </div>
        </li>
      )}
    </ol>
  );
}
