import type { Locale } from "@/data/types";

export const SITE_URL = "https://nabil-dawud.vercel.app";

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
