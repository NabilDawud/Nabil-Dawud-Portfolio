import test from "node:test";
import assert from "node:assert";
import React, { type ComponentProps, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ContactSidebar } from "@/components/contact/ContactSidebar";
import { Footer } from "@/components/layout/Footer";
import { StructuredData } from "@/components/seo/StructuredData";
import { personalBrand } from "@/data/personal";
import { LanguageProvider } from "@/i18n";

type ProviderProps = ComponentProps<typeof LanguageProvider>;

const links = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map(([, href]) => href);

// The phone menu is checked in a browser: tests/site/flows.contract.test.ts
test("The YouTube channel stands beside GitHub and LinkedIn, everywhere they are named", () => {
  const profiles = Object.values(personalBrand.socials);
  assert.ok(profiles.includes("https://www.youtube.com/@nabil-dawud"));

  for (const locale of ["en", "ar"] as const) {
    const show = (node: ReactNode) =>
      renderToStaticMarkup(React.createElement(LanguageProvider, { initialLocale: locale } as ProviderProps, node));
    const places = {
      footer: show(React.createElement(Footer)),
      "contact page": show(React.createElement(ContactSidebar)),
    };
    for (const [place, html] of Object.entries(places)) {
      assert.deepStrictEqual(links(html).filter((href) => profiles.includes(href)), profiles, `${place} (${locale})`);
    }

    // The same list for search engines, which connect the profiles to the person.
    const [person] = renderToStaticMarkup(React.createElement(StructuredData, { locale })).match(/{.*?}(?=<\/script>)/) ?? [];
    assert.deepStrictEqual(JSON.parse(person ?? "{}").sameAs, profiles);
  }
});
