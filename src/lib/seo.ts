import type { Locale, Localized } from "@/data/types";

export const SITE_URL = "https://nabil-dawud.vercel.app";

/** What search results, browser tabs and shared links say about the site. */
export const siteText: Record<"title" | "description", Localized> = {
  title: {
    en: "Nabil Dawud — Software Engineer | Backend & Scalable Systems",
    ar: "نبيل داود — مهندس برمجيات | أنظمة خلفية قابلة للتوسع",
  },
  description: {
    en: "Personal portfolio of Nabil Dawud, Software Engineer focused on Laravel, APIs, and scalable systems. Gaza, Palestine.",
    ar: "الموقع الشخصي لنبيل داود، مهندس برمجيات متخصص في Laravel والواجهات البرمجية (APIs) والأنظمة القابلة للتوسع. غزة، فلسطين.",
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
