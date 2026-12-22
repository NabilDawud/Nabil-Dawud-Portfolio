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
            title: en ? "Private Transmission" : "تسليم مباشر مشفر",
            text: en
              ? "Transmitted directly to Nabil's private inbox without intermediary logging."
              : "تصل رسالتك مباشرة لصندوق البريد الخاص دون تخزين وسيط.",
          },
          {
            title: en ? "24–48h Response" : "رد خلال 24–48 ساعة",
            text: en
              ? "Prompt replies to project inquiries and engineering opportunities."
              : "استجابة سريعة لفرص العمل الهندسية ومقترحات المشاريع.",
          },
          {
            title: en ? "Spam Protected" : "حماية متقدمة",
            text: en
              ? "Zero plaintext emails exposed; honeypot & atomic rate limiting enabled."
              : "حماية ضد الرسائل العشوائية والحد من تكرار الطلبات تلقائياً.",
          },
        ]}
      />
    </PageHeader>
  );
}
