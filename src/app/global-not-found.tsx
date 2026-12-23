import type { Metadata } from "next";
import { headers } from "next/headers";
import { SiteDocument } from "@/components/layout/SiteDocument";
import { NotFoundView } from "@/components/layout/NotFoundView";
import { personalBrand } from "@/data/personal";
import { arDictionary, enDictionary, type Locale } from "@/i18n";
import "./fonts.css";
import "./globals.css";

/** src/proxy.ts names the language of every address. */
async function requestLocale(): Promise<Locale> {
  return (await headers()).get("x-locale") === "ar" ? "ar" : "en";
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  const { missing } = locale === "ar" ? arDictionary : enDictionary;
  return { title: `${missing.tabTitle} | ${personalBrand.name[locale]}`, robots: { index: false } };
}

/**
 * For every address that matches no page, and for projects that don't exist.
 * It arrives as finished HTML. notFound() inside a page would send an empty
 * document that the browser fills in later.
 */
export default async function GlobalNotFound() {
  return (
    <SiteDocument locale={await requestLocale()}>
      <NotFoundView />
    </SiteDocument>
  );
}
