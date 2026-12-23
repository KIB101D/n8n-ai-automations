"use client";

import { REVENUES, TEAM_SIZES } from "@/agent/types";
import { EXAMPLES } from "@/data/examples";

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
  lead: LeadForm;
  exampleId: string | null;
  running: boolean;
  onPick: (id: string) => void;
  onChange: (lead: LeadForm) => void;
  onSubmit: () => void;
};

export function LeadFormPanel({ lead, exampleId, running, onPick, onChange, onSubmit }: Props) {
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
        <legend>Готові заявки</legend>
        {EXAMPLES.map((ex) => (
          <button key={ex.id} type="button" aria-pressed={ex.id === exampleId} disabled={running} onClick={() => onPick(ex.id)}>
            {ex.label}
          </button>
        ))}
      </fieldset>

      <div className="field">
        <label htmlFor="request">Запит</label>
        <textarea {...bind("request")} rows={6} maxLength={1500} required placeholder="Хто ви, який бізнес і що хочете змінити" />
      </div>
      <div className="pair">
        <div className="field">
          <label htmlFor="name">Ім&apos;я</label>
          <input {...bind("name")} maxLength={80} required autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input {...bind("email")} type="email" maxLength={120} required autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="company">Компанія</label>
          <input {...bind("company")} maxLength={120} autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="niche">Ніша</label>
          <input {...bind("niche")} maxLength={120} autoComplete="off" />
        </div>
        <div className="field wide">
          <label htmlFor="website">Сайт</label>
          <input {...bind("website")} maxLength={200} inputMode="url" autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="team_size">Розмір команди</label>
          <select {...bind("team_size")}>
            <option value="">Не вказано</option>
            {TEAM_SIZES.map((v) => <option key={v}>{v}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="revenue">Річний оборот</label>
          <select {...bind("revenue")}>
            <option value="">Не вказано</option>
            {REVENUES.map((v) => <option key={v}>{v}</option>)}
          </select>
        </div>
      </div>

      <button className="primary" disabled={running}>
        {running ? "Агент працює" : "Віддати агенту"}
      </button>
      <p className="hint">
        Заявка нікуди не зберігається, листи не надсилаються. Текст обробляє Gemini, тому краще без справжніх особистих даних.
      </p>
    </form>
  );
}
