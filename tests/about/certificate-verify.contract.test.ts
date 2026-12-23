import test from "node:test";
import assert from "node:assert";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CertificationsGallery } from "@/components/about";
import { CertificateLightbox } from "@/components/about/CertificateLightbox";
import { getAllCertifications, getCertificateSlides } from "@/data/certifications-helpers";
import { LanguageProvider } from "@/i18n";
import { enDictionary } from "@/i18n/dictionaries/en";
import { arDictionary } from "@/i18n/dictionaries/ar";

type ProviderProps = React.ComponentProps<typeof LanguageProvider>;

const linked = getAllCertifications().filter((c) => c.verifyUrl);
const noop = () => {};

for (const [locale, dict] of [["en", enDictionary], ["ar", arDictionary]] as const) {
  const render = (node: React.ReactElement) =>
    renderToStaticMarkup(React.createElement(LanguageProvider, { initialLocale: locale } as ProviderProps, node));
  const links = (html: string) =>
    [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g)]
      .filter(([, , text]) => text.includes(dict.about.verifyCertificate))
      .map(([tag, href]) => ({ tag, href: href.replaceAll("&amp;", "&") }));

  test(`A certificate with a checking page links to it, on the card and in the viewer (${locale})`, () => {
    const card = links(render(React.createElement(CertificationsGallery)));
    assert.ok(linked.length > 0);
    assert.deepStrictEqual(card.map((a) => a.href), linked.map((c) => c.verifyUrl));

    getCertificateSlides().forEach((slide, index, slides) => {
      const viewer = links(
        render(React.createElement(CertificateLightbox, { slides, index, onIndexChange: noop, onClose: noop }))
      );
      assert.deepStrictEqual(viewer.map((a) => a.href), slide.verifyUrl ? [slide.verifyUrl] : [], slide.key);
      for (const a of viewer) assert.match(a.tag, /target="_blank" rel="noopener noreferrer"/);
    });
  });
}

test("The English certificate opens on its issuer's own page, not on the QR code's site", () => {
  const english = getAllCertifications().find((c) => c.id === "english-b2");
  assert.strictEqual(english?.verifyUrl, "https://portaliact.org/?id=IACT-2026-1063");
});
