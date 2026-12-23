import type { AgentEvent } from "@/agent/types";

const sec = (ms: number) => (ms < 100 ? "миттєво" : `${(ms / 1000).toFixed(1).replace(".", ",")} с`);

const TOOL = {
  company_history: "Агент вирішив пошукати компанію в минулих заявках",
  company_website: "Агент вирішив відкрити сайт компанії",
};

type Row = { who: "agent" | "code"; title: string; note?: string; time?: string; bad?: boolean };

function toRow(e: AgentEvent): Row | null {
  switch (e.type) {
    case "duplicate_check":
      return {
        who: "code",
        title: "Код перевірив, чи писали з цієї пошти",
        note: e.found ? "Така заявка вже є, модель не потрібна" : "Нова пошта, передаємо агенту",
        time: sec(e.ms),
      };
    case "tool":
      return { who: "agent", title: TOOL[e.name], note: `${e.input ? `«${e.input}». ` : ""}${e.note}`, time: sec(e.ms), bad: !e.ok };
    case "correction":
      return { who: "code", title: "Код відхилив відповідь і попросив виправити", note: `Не за схемою: ${e.problems.map((p) => p.split(":")[0]).join(", ")}`, bad: true };
    case "analysis":
      return { who: "agent", title: "Агент оцінив п'ять сигналів і написав чернетку", note: e.model, time: sec(e.ms) };
    case "result":
      return e.result.segment === "duplicate" || e.result.segment === "spam" ? null : { who: "code", title: "Код порахував бал", note: "Модель бала не бачить і змінити не може" };
    default:
      return null;
  }
}

export function Trace({ events, running }: { events: AgentEvent[]; running: boolean }) {
  const rows = events.map(toRow).filter((r) => r !== null);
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
          <div><strong>{events.length < 2 ? "Відкриваю заявку" : "Агент думає, що робити далі"}</strong></div>
        </li>
      )}
    </ol>
  );
}
