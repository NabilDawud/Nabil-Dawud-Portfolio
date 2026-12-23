import type { Metadata } from "next";
import { defaultLocale, type Locale } from "@/i18n";
import { SiteDocument } from "@/components/layout/SiteDocument";
import { personalBrand } from "@/data/personal";
import { shareImages, siteText } from "@/lib/seo";
import "../fonts.css";
import "../globals.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const lang: Locale = (await params).locale === "ar" ? "ar" : "en";

  return {
    metadataBase: new URL("https://nabil-dawud.vercel.app"),
    title: {
      template: `%s | ${personalBrand.name[lang]}`,
      default: siteText.title[lang],
    },
    description: siteText.description[lang],
    authors: [{ name: "Nabil Dawud", url: "https://nabil-dawud.vercel.app" }],
    creator: "Nabil Dawud",
    publisher: "Nabil Dawud",
    openGraph: {
      type: "website",
      locale: lang === "ar" ? "ar_AR" : "en_US",
      alternateLocale: [lang === "ar" ? "en_US" : "ar_AR"],
      url: "https://nabil-dawud.vercel.app",
      siteName: "Nabil Dawud Portfolio",
      title: siteText.title[lang],
      description: siteText.description[lang],
      images: shareImages(lang),
    },
    // Title, text and picture come from each page's openGraph, in its own language.
    twitter: { card: "summary_large_image" },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

// Any other address gets the finished 404 page (src/app/global-not-found.tsx).
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ locale: "en" }, { locale: "ar" }];
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  return <SiteDocument locale={locale === "ar" ? "ar" : defaultLocale}>{children}</SiteDocument>;
}
