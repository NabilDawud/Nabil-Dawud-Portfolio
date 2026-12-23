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
    title: { en: "Backend Architecture & REST APIs", ar: "الأنظمة الخلفية وواجهات API" },
    description: {
      en: "Structured APIs, request validation, and separate service layers in modern Laravel, tested and deployed through GitHub Actions.",
      ar: "واجهات برمجية منظّمة، وتحقّق من كل طلب، وطبقات واضحة في Laravel، مع اختبارات ونشر آلي عبر GitHub Actions.",
    },
    skills: ["REST APIs", "Laravel", "GitHub Actions (CI/CD)"],
  },
  {
    id: "access",
    title: { en: "Authentication & Access Systems", ar: "تسجيل الدخول والصلاحيات" },
    description: {
      en: "Token security, social sign-in, organization access controls, and multi-role workflows.",
      ar: "رموز دخول آمنة، ودخول بحساب Google، وصلاحيات واضحة لكل مؤسسة ولكل دور.",
    },
    skills: ["JWT Authentication", "Google OAuth / Socialite", "Organization Access Control", "Multi-Role Workflows"],
  },
  {
    id: "databases",
    title: { en: "Relational Databases & Schema Modeling", ar: "تصميم قواعد البيانات" },
    description: {
      en: "Normalized relational schemas, index strategies, SQLite test suites, and migrations.",
      ar: "جداول مترابطة بلا تكرار، وفهارس تسرّع البحث، وتغييرات منظّمة، واختبارات آلية عبر SQLite.",
    },
    skills: ["Relational Database Design"],
  },
  {
    id: "offline",
    title: { en: "Offline-First & Resilient Systems", ar: "أنظمة تعمل دون اتصال" },
    description: {
      en: "Route planning on a cached graph without internet, with clear GPS freshness.",
      ar: "ينقطع الإنترنت ويبقى تخطيط الرحلة يعمل من شبكة محفوظة على الهاتف، مع عمر واضح لكل موقع GPS.",
    },
    skills: [],
    projects: ["meshwar"],
  },
  {
    id: "fullstack",
    title: { en: "Full-Stack with React", ar: "Full Stack مع React" },
    description: {
      en: "React and TypeScript interfaces on top of my Laravel backends through Inertia.js, plus Next.js and Arabic right-to-left layouts.",
      ar: "واجهات React وTypeScript فوق أنظمة Laravel التي أبنيها عبر Inertia.js، ومعها Next.js وتصاميم عربية من اليمين إلى اليسار.",
    },
    skills: ["React", "TypeScript", "Inertia.js", "Next.js"],
  },
  {
    id: "ai",
    title: { en: "Responsible AI‑Assisted Engineering", ar: "الذكاء الاصطناعي بمسؤولية" },
    description: {
      en: "CLI tools and AI agents for planning, test generation, and code review.",
      ar: "أدوات ووكلاء للتخطيط وكتابة الاختبارات ومراجعة الكود، والقرار يبقى لي.",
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
