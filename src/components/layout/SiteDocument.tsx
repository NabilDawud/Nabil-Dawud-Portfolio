import React from "react";
import { preload } from "react-dom";
import { LanguageProvider, getDirection, type Locale } from "@/i18n";
import { StructuredData } from "@/components/seo/StructuredData";
import { localeFonts } from "@/lib/fonts";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";

/** The whole HTML document around a page, in one language. */
export function SiteDocument({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  for (const font of localeFonts[locale]) {
    preload(font, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }

  return (
    // The data attribute lets Next open a new page at its top, without the smooth scrolling of globals.css.
    <html lang={locale} dir={getDirection(locale)} data-scroll-behavior="smooth" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-obsidian text-ivory selection:bg-champagne/30 selection:text-ivory">
        <StructuredData locale={locale} />
        <LanguageProvider initialLocale={locale}>
          <Navbar />
          <div className="flex-1 flex flex-col">{children}</div>
          <Footer />
        </LanguageProvider>
      </body>
    </html>
  );
}
