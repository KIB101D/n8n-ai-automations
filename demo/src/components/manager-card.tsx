"use client";

import { useState } from "react";
import type { Result } from "@/agent/types";
import { SEGMENT } from "./tally";

const date = (iso: string) => new Date(iso).toLocaleDateString("uk-UA", { day: "numeric", month: "long", timeZone: "Europe/Kyiv" });

type Props = { result: Result; name: string; email: string; company: string };

/** The end of the line: what a sales manager would actually receive. */
export function ManagerCard({ result, name, email, company }: Props) {
  const { segment, score, analysis, duplicateOf } = result;
  const [draft, setDraft] = useState(analysis?.draft_message ?? "");
  const [editing, setEditing] = useState(false);
  const [sent, setSent] = useState(false);

  if (segment === "duplicate" && duplicateOf) {
    return (
      <section className="card">
        <h2>{SEGMENT.duplicate}</h2>
        <p>З цієї пошти вже писали {date(duplicateOf.received_at)}: «{duplicateOf.request}»</p>
        <p className="quiet">Менеджер отримає коротке нагадування з першою заявкою, щоб відповісти саме на неї. Модель не викликалася, це нічого не коштувало.</p>
      </section>
    );
  }
  if (!analysis) return null;

  if (segment === "cold" || segment === "spam") {
    return (
      <section className="card">
        <h2>{segment === "spam" ? SEGMENT.spam : "Менеджера не турбуємо"}</h2>
        <p>{analysis.summary}</p>
        {analysis.reasons.length > 0 && <ul>{analysis.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
        <p className="quiet">У робочій версії заявка тихо записується в таблицю, сповіщення не приходить.</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h2>Що отримає менеджер у Telegram</h2>
      <div className="message">
        <p className="lead-line"><b>{SEGMENT[segment]}, {score} балів</b><span>{name}{company && `, ${company}`}</span></p>
        <p>{analysis.summary}</p>
        {analysis.reasons.length > 0 && <><h3>Чому така оцінка</h3><ul>{analysis.reasons.map((r) => <li key={r}>{r}</li>)}</ul></>}
        {analysis.company_notes && <><h3>Що знайшов про компанію</h3><p>{analysis.company_notes}</p></>}
        {analysis.missing_info.length > 0 && <><h3>Що варто уточнити</h3><ul>{analysis.missing_info.map((r) => <li key={r}>{r}</li>)}</ul></>}
        <h3><label htmlFor="draft">Чернетка відповіді</label></h3>
        <textarea id="draft" value={draft} readOnly={!editing || sent} onChange={(e) => setDraft(e.target.value)} rows={7} />
        {sent ? (
          <p className="sent" role="status">У робочій версії цей лист щойно пішов би на {email}. У демо він нікуди не відправлений.</p>
        ) : (
          <div className="actions">
            <button type="button" className="primary" onClick={() => setSent(true)}>Надіслати</button>
            <button type="button" onClick={() => setEditing((v) => !v)}>{editing ? "Готово" : "Редагувати"}</button>
          </div>
        )}
      </div>
    </section>
  );
}
