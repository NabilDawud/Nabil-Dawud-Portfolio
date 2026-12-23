import type { Locale, Localized } from "@/data/types";

export const SITE_URL = "https://nabil-dawud.vercel.app";

/** What search results, browser tabs and shared links say about the site. */
export const siteText: Record<"title" | "description", Localized> = {
  title: {
    en: "Nabil Dawud — Software Engineer | Backend & Scalable Systems",
    ar: "نبيل داود — مهندس برمجيات | أنظمة خلفية بـ Laravel",
  },
  description: {
    en: "Nabil Dawud, Software Engineer in Gaza, Palestine. Laravel backends, APIs, and scalable systems, with React on the front end. See the projects and how they work.",
    ar: "نبيل داود، مهندس برمجيات من غزة، فلسطين. يبني الأنظمة الخلفية والواجهات البرمجية (APIs) بـ Laravel، ويكمّلها بواجهات React. شاهد مشاريعه وكيف تعمل.",
  },
};

/** The picture shown when a link is shared. Made by `npm run brand:pictures`. */
export function shareImages(locale: Locale) {
  return [
    {
      url: `${SITE_URL}/assets/images/share-${locale}.jpg`,
      width: 1200,
      height: 630,
      alt: locale === "ar" ? "نبيل داود، مهندس برمجيات" : "Nabil Dawud, Software Engineer",
      type: "image/jpeg",
    },
  ];
}
