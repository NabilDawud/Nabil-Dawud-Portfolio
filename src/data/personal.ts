import { Localized } from "./types";

export interface PersonalBrand {
  name: Localized;
  title: Localized;
  location: Localized;
  availability: Localized;
  headline: {
    lead: Localized;
    accent: Localized;
  };
  supportingStatement: Localized;
  bioPreview: Localized;
  socials: {
    github: string;
    linkedin: string;
    youtube: string;
  };
}

export interface CVConfig {
  isAvailable: boolean;
  statusMessage: Localized;
}

export const cvConfig: CVConfig = {
  isAvailable: false,
  statusMessage: {
    en: "CV available upon request",
    ar: "السيرة الذاتية متاحة عند الطلب",
  },
};

export const personalBrand: PersonalBrand = {
  name: {
    en: "Nabil Dawud",
    ar: "نبيل داود",
  },
  title: {
    en: "Software Engineer — Backend / Full Stack",
    ar: "مهندس برمجيات — أنظمة خلفية وFull Stack",
  },
  location: {
    en: "Gaza, Palestine",
    ar: "غزة، فلسطين",
  },
  availability: {
    en: "Open to Work & Collaboration",
    ar: "متاح للعمل والتعاون",
  },
  headline: {
    lead: {
      en: "Thoughtful Engineering.",
      ar: "أبني ما لا تراه،",
    },
    accent: {
      en: "Powerful Backends.",
      ar: "ليعمل ما تراه.",
    },
  },
  supportingStatement: {
    en: "Software Engineer focused on Laravel, APIs, and scalable systems, with React on the front end.",
    ar: "مهندس برمجيات، أطوّر الأنظمة الخلفية بـ Laravel من قاعدة البيانات إلى الـ API، وأكمّلها بواجهات React.",
  },
  bioPreview: {
    en: "Computer Systems Engineering graduate from Al-Azhar University building backend systems with Laravel, clear APIs, offline-first features, and React interfaces on top.",
    ar: "خريج هندسة أنظمة الحاسوب من جامعة الأزهر. يبني الأنظمة الخلفية بـ Laravel، وواجهات برمجية واضحة، وميزات تعمل دون اتصال، ويكمّلها بواجهات React.",
  },
  socials: {
    github: "https://github.com/NabilDawud",
    linkedin: "https://linkedin.com/in/nabil-dawud",
    youtube: "https://www.youtube.com/@nabil-dawud",
  },
};
