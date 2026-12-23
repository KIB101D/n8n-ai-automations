import type { LeadForm } from "@/components/lead-form";

export type Example = { id: string; label: string; lead: LeadForm };

/** Labels describe the situation and leave the verdict to the agent. */
export const EXAMPLES: Example[] = [
  {
    id: "owner",
    label: "Власник із чітким запитом",
    lead: {
      name: "Андрій", email: "andriy@budmaister.ua", company: "БудМайстер", website: "", niche: "Будівництво приватних будинків",
      team_size: "21–50", revenue: "$300k–$1M",
      request: "Я власник будівельної компанії, у нас 35 людей. Хочу вийти з продажами в Київську та Львівську області, але зараз великі угоди закриваю тільки я, і це стеля. Потрібна система найму менеджерів і контроль воронки. Готовий почати цього місяця.",
    },
  },
  {
    id: "website",
    label: "Компанія із сайтом",
    lead: {
      name: "Марина", email: "maryna@casacast.example.com", company: "Casacast", website: "https://casacast-demo-gamma.vercel.app/", niche: "",
      team_size: "6–20", revenue: "",
      request: "Маю агенцію, хочу вибудувати відділ продажів, щоб заявки не губилися. Думаю почати за місяць-два.",
    },
  },
  {
    id: "history",
    label: "Колега вже писав",
    lead: {
      name: "Юлія", email: "yulia@printlab.ua", company: "PrintLab", website: "", niche: "Поліграфія",
      team_size: "21–50", revenue: "$300k–$1M",
      request: "Я менеджерка з продажів у PrintLab. Керівник доручив дізнатися, як клуб допомагає будувати відділ продажів і коли можна почати. Хочемо стартувати цього місяця.",
    },
  },
  {
    id: "vague",
    label: "Розмитий запит",
    lead: {
      name: "Роман", email: "roman@codekids.school", company: "CodeKids", website: "", niche: "Онлайн-школа програмування для дітей",
      team_size: "6–20", revenue: "", request: "Власник онлайн-школи. Хочеться розвиватися і нових знайомств із підприємцями.",
    },
  },
  {
    id: "ad",
    label: "Реклама послуг",
    lead: {
      name: "SEO Pro", email: "sales@seo-pro-agency.biz", company: "SEO Pro", website: "", niche: "", team_size: "", revenue: "",
      request: "Пропонуємо просування вашого сайту в ТОП Google за 30 днів. Знижка 50% для вашого клубу, напишіть нам!",
    },
  },
  {
    id: "repeat",
    label: "Пише вдруге",
    lead: {
      name: "Олена", email: "olena@kavarnia.ua", company: "Кав'ярні «Зерно»", website: "", niche: "Кав'ярні",
      team_size: "6–20", revenue: "$50k–$300k", request: "Надсилаю заявку ще раз, бо мені так і не відповіли.",
    },
  },
];
