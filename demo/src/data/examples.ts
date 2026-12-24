import type { LeadForm } from "@/components/lead-form";
import type { Lang } from "@/i18n/lang";

export type Example = { id: string; label: string; lead: LeadForm };

const en: Example[] = [
  {
    id: "owner",
    label: "Owner with a clear goal",
    lead: {
      name: "Andrii", email: "andriy@budmaister.ua", company: "BudMaister", website: "", niche: "Building private houses",
      team_size: "21–50", revenue: "$300k–$1M",
      request: "I own a construction company, there are 35 of us. I want to take sales into the Kyiv and Lviv regions, but right now I am the only one closing big deals, and that is our ceiling. We need a system for hiring sales managers and control over the pipeline. Ready to start this month.",
    },
  },
  {
    id: "website",
    label: "Company with a website",
    lead: {
      name: "Maryna", email: "maryna@casacast.example.com", company: "Casacast", website: "https://casacast-demo-gamma.vercel.app/", niche: "",
      team_size: "6–20", revenue: "",
      request: "I run an agency and want to build a sales team so that enquiries stop getting lost. Thinking of starting in a month or two.",
    },
  },
  {
    id: "history",
    label: "A colleague wrote before",
    lead: {
      name: "Yuliia", email: "yulia@printlab.ua", company: "PrintLab", website: "", niche: "Printing",
      team_size: "21–50", revenue: "$300k–$1M",
      request: "I am a sales manager at PrintLab. My boss asked me to find out how the club helps with building a sales team and when we could start. We would like to begin this month.",
    },
  },
  {
    id: "vague",
    label: "Vague request",
    lead: {
      name: "Roman", email: "roman@codekids.school", company: "CodeKids", website: "", niche: "Online coding school for kids",
      team_size: "6–20", revenue: "", request: "I own an online school. I would like to grow and meet other entrepreneurs.",
    },
  },
  {
    id: "ad",
    label: "Someone selling services",
    lead: {
      name: "SEO Pro", email: "sales@seo-pro-agency.biz", company: "SEO Pro", website: "", niche: "", team_size: "", revenue: "",
      request: "We will get your website to the TOP of Google in 30 days. 50% off for your club, write to us!",
    },
  },
  {
    id: "repeat",
    label: "Writing again",
    lead: {
      name: "Olena", email: "olena@kavarnia.ua", company: "Zerno Coffee", website: "", niche: "Coffee shops",
      team_size: "6–20", revenue: "$50k–$300k", request: "Sending my application again, because I never got a reply.",
    },
  },
];

const uk: Example[] = [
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

/** Labels describe the situation and leave the verdict to the agent. */
export const EXAMPLES: Record<Lang, Example[]> = { en, uk };
