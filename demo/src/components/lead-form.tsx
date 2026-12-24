"use client";

import { REVENUES, TEAM_SIZES } from "@/agent/types";
import { EXAMPLES } from "@/data/examples";
import { DICTIONARIES } from "@/i18n/dictionary";
import type { Lang } from "@/i18n/lang";

export type LeadForm = {
  name: string;
  email: string;
  company: string;
  website: string;
  niche: string;
  team_size: string;
  revenue: string;
  request: string;
};

type Props = {
  lang: Lang;
  lead: LeadForm;
  exampleId: string | null;
  running: boolean;
  onPick: (id: string) => void;
  onChange: (lead: LeadForm) => void;
  onSubmit: () => void;
};

export function LeadFormPanel({ lang, lead, exampleId, running, onPick, onChange, onSubmit }: Props) {
  const t = DICTIONARIES[lang].form;
  const bind = (key: keyof LeadForm) => ({
    id: key,
    name: key,
    value: lead[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      onChange({ ...lead, [key]: e.target.value }),
  });

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <fieldset className="examples">
        <legend>{t.examples}</legend>
        {EXAMPLES[lang].map((ex) => (
          <button key={ex.id} type="button" aria-pressed={ex.id === exampleId} disabled={running} onClick={() => onPick(ex.id)}>
            {ex.label}
          </button>
        ))}
      </fieldset>

      <div className="field">
        <label htmlFor="request">{t.request}</label>
        <textarea {...bind("request")} rows={6} maxLength={1500} required placeholder={t.placeholder} />
      </div>
      <div className="pair">
        <div className="field">
          <label htmlFor="name">{t.name}</label>
          <input {...bind("name")} maxLength={80} required autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="email">{t.email}</label>
          <input {...bind("email")} type="email" maxLength={120} required autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="company">{t.company}</label>
          <input {...bind("company")} maxLength={120} autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="niche">{t.niche}</label>
          <input {...bind("niche")} maxLength={120} autoComplete="off" />
        </div>
        <div className="field wide">
          <label htmlFor="website">{t.website}</label>
          <input {...bind("website")} maxLength={200} inputMode="url" autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="team_size">{t.team}</label>
          <select {...bind("team_size")}>
            <option value="">{t.empty}</option>
            {TEAM_SIZES[lang].map((v) => <option key={v}>{v}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="revenue">{t.revenue}</label>
          <select {...bind("revenue")}>
            <option value="">{t.empty}</option>
            {REVENUES[lang].map((v) => <option key={v}>{v}</option>)}
          </select>
        </div>
      </div>

      <button className="primary" disabled={running}>
        {running ? t.running : t.submit}
      </button>
      <p className="hint">{t.hint}</p>
    </form>
  );
}
