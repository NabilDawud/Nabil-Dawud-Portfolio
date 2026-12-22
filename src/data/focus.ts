import type { Localized } from "./types";

/**
 * What the home page says Nabil works on. The projects under each item are not
 * written here: they come from `verifiedInProjects` in content/skills.json.
 */
export interface FocusArea {
  id: string;
  title: Localized;
  description: Localized;
  /** Skill names from content/skills.json that prove this area. */
  skills: string[];
  /** Projects that prove it without a matching skill. */
  projects?: string[];
  /** Show the AI tools instead of projects. */
  tools?: true;
}

export const focusAreas: FocusArea[] = [
  {
    id: "backend",
    title: { en: "Backend Architecture & REST APIs", ar: "هندسة الأنظمة الخلفية والواجهات البرمجية" },
    description: {
      en: "Structured API design, request validation, and service-layer decoupling in modern Laravel.",
      ar: "بناء واجهات برمجية مهيكلة وفصل طبقات الخدمات في بيئة Laravel الحديثة.",
    },
    skills: ["REST APIs", "Laravel"],
  },
  {
    id: "access",
    title: { en: "Authentication & Access Systems", ar: "أنظمة المصادقة والتحكم بالوصول" },
    description: {
      en: "Token security, social sign-in, organization access controls, and multi-role workflows.",
      ar: "مصادقة الرموز المشفرة، الدخول الاجتماعي، صلاحيات المؤسسات، وتدفقات متعددة الأدوار.",
    },
    skills: ["JWT Authentication", "Google OAuth / Socialite", "Organization Access Control", "Multi-Role Workflows"],
  },
  {
    id: "databases",
    title: { en: "Relational Databases & Schema Modeling", ar: "قواعد البيانات والنمذجة العلائقية" },
    description: {
      en: "Normalized relational schemas, index strategies, SQLite test suites, and migrations.",
      ar: "مخططات علائقية معيارية، فهرسة موجهة، اختبارات آلية عبر SQLite، وترحيل منظم للبيانات.",
    },
    skills: ["Relational Database Design"],
  },
  {
    id: "offline",
    title: { en: "Offline-First & Resilient Systems", ar: "الأنظمة التي تعمل بلا اتصال والحلول المرنة" },
    description: {
      en: "Route planning on a cached graph without internet, with clear GPS freshness.",
      ar: "ملاحة عبر شبكة مسارات مخزنة محلياً عند انقطاع الإنترنت، مع مؤشرات حداثة بيانات GPS.",
    },
    skills: [],
    projects: ["meshwar"],
  },
  {
    id: "fullstack",
    title: { en: "Modern Full-Stack & Tooling", ar: "التطوير المتكامل وخطوط النشر والتشغيل" },
    description: {
      en: "Server rendering, Arabic RTL styling, and CI/CD with GitHub Actions and Dokku.",
      ar: "واجهات عربية متوافقة مع RTL، وأتمتة النشر عبر GitHub Actions وDokku.",
    },
    skills: ["Next.js", "GitHub Actions (CI/CD)"],
  },
  {
    id: "ai",
    title: { en: "Responsible AI‑Assisted Engineering", ar: "هندسة البرمجيات المعززة بالذكاء الاصطناعي" },
    description: {
      en: "CLI tools and AI agents for planning, test generation, and code review.",
      ar: "أدوات الطرفية ووكلاء الذكاء الاصطناعي للتخطيط، وتوليد الاختبارات، وتدقيق الجودة.",
    },
    skills: [],
    tools: true,
  },
];

/** Slugs of the projects behind an area, in the order of `known`. */
export function projectsForArea(
  area: FocusArea,
  groups: { skills: { name: string; verifiedInProjects?: string[] }[] }[],
  known: string[]
): string[] {
  const proven = new Set(area.projects ?? []);
  for (const skill of groups.flatMap((group) => group.skills)) {
    if (area.skills.includes(skill.name)) skill.verifiedInProjects?.forEach((slug) => proven.add(slug));
  }
  return known.filter((slug) => proven.has(slug));
}
