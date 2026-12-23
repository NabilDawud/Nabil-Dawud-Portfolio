import test from "node:test";
import assert from "node:assert";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import AboutPage from "@/app/[locale]/about/page";
import { journeyEntries } from "@/data/journey";
import { LanguageProvider } from "@/i18n";
import { commaDash, keepJoined } from "@/lib/utils";

type ProviderProps = React.ComponentProps<typeof LanguageProvider>;

/** The words of a page, without tags. */
const words = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replace(/\s+/g, " ");

test("The about page tells the whole journey, in both languages", () => {
  for (const locale of ["en", "ar"] as const) {
    const page = words(
      renderToStaticMarkup(
        React.createElement(LanguageProvider, { initialLocale: locale } as ProviderProps, React.createElement(AboutPage))
      )
    );
    const shown = (text: string) => page.includes(words(keepJoined(text)));
    for (const entry of journeyEntries) {
      assert.ok(shown(commaDash(entry.title[locale], locale)), `${locale}: title of ${entry.id}`);
      assert.ok(shown(entry.organization[locale]), `${locale}: organization of ${entry.id}`);
      assert.ok(shown(entry.description[locale]), `${locale}: description of ${entry.id}`);
      for (const highlight of entry.highlights[locale]) {
        assert.ok(shown(highlight), `${locale}: ${highlight}`);
      }
    }
  }
});
