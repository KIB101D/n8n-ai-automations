"use client";

import { useState } from "react";
import type { Result } from "@/agent/types";
import type { Dictionary } from "@/i18n/dictionary";

type Props = { dict: Dictionary; result: Result; name: string; email: string; company: string };

/** The end of the line: what a sales manager would actually receive. */
export function ManagerCard({ dict, result, name, email, company }: Props) {
  const t = dict.card;
  const { segment, score, analysis, duplicateOf } = result;
  const [draft, setDraft] = useState(analysis?.draft_message ?? "");
  const [editing, setEditing] = useState(false);
  const [sent, setSent] = useState(false);

  if (segment === "duplicate" && duplicateOf) {
    const date = new Date(duplicateOf.received_at).toLocaleDateString(dict.locale, { day: "numeric", month: "long", timeZone: "Europe/Kyiv" });
    return (
      <section className="card">
        <h2>{dict.segment.duplicate}</h2>
        <p>{t.repeat(date, duplicateOf.request)}</p>
        <p className="quiet">{t.repeatNote}</p>
      </section>
    );
  }
  if (!analysis) return null;

  if (segment === "cold" || segment === "spam") {
    return (
      <section className="card">
        <h2>{segment === "spam" ? dict.segment.spam : t.quietTitle}</h2>
        <p>{analysis.summary}</p>
        {analysis.reasons.length > 0 && <ul>{analysis.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
        <p className="quiet">{t.quiet}</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h2>{t.title}</h2>
      <div className="message">
        <p className="lead-line"><b>{dict.segment[segment]}, {t.points(score ?? 0)}</b><span>{name}{company && `, ${company}`}</span></p>
        <p>{analysis.summary}</p>
        {analysis.reasons.length > 0 && <><h3>{t.why}</h3><ul>{analysis.reasons.map((r) => <li key={r}>{r}</li>)}</ul></>}
        {analysis.company_notes && <><h3>{t.found}</h3><p>{analysis.company_notes}</p></>}
        {analysis.missing_info.length > 0 && <><h3>{t.clarify}</h3><ul>{analysis.missing_info.map((r) => <li key={r}>{r}</li>)}</ul></>}
        <h3><label htmlFor="draft">{t.draft}</label></h3>
        <textarea id="draft" value={draft} readOnly={!editing || sent} onChange={(e) => setDraft(e.target.value)} rows={7} />
        {sent ? (
          <p className="sent" role="status">{t.sent(email)}</p>
        ) : (
          <div className="actions">
            <button type="button" className="primary" onClick={() => setSent(true)}>{t.send}</button>
            <button type="button" onClick={() => setEditing((v) => !v)}>{editing ? t.done : t.edit}</button>
          </div>
        )}
      </div>
    </section>
  );
}
