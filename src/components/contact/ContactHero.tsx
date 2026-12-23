"use client";

import React from "react";
import { useLanguage } from "@/i18n";
import { PageHeader } from "../layout/PageHeader";
import { Pillars } from "../layout/Pillars";

export function ContactHero() {
  const { t, locale } = useLanguage();
  const en = locale === "en";

  return (
    <PageHeader id="contact-hero-heading" title={t.contact.sectionTitle} subtitle={t.contact.sectionSubtitle}>
      <Pillars
        items={[
          {
            title: en ? "Straight to My Inbox" : "تصلني مباشرة",
            text: en
              ? "Your message goes to my private inbox, and I read it myself."
              : "رسالتك تذهب إلى بريدي الخاص، وأقرؤها بنفسي.",
          },
          {
            title: en ? "24–48h Response" : "رد خلال 24–48 ساعة",
            text: en
              ? "Prompt replies to project inquiries and engineering opportunities."
              : "أرد على فرص العمل ومقترحات المشاريع بسرعة.",
          },
          {
            title: en ? "Spam Protected" : "خصوصيتك محفوظة",
            text: en
              ? "The form blocks spam, and no email address is shown on the site."
              : "النموذج يمنع الرسائل المزعجة، ولا يظهر بريدك لأحد غيري.",
          },
        ]}
      />
    </PageHeader>
  );
}
