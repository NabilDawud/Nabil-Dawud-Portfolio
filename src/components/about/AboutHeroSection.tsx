"use client";

import React from "react";
import { useLanguage } from "@/i18n";
import { PageHeader } from "../layout/PageHeader";
import { Pillars } from "../layout/Pillars";

export function AboutHeroSection() {
  const { t, locale } = useLanguage();
  const en = locale === "en";

  return (
    <PageHeader id="about-hero-heading" title={t.about.sectionTitle} subtitle={t.about.sectionSubtitle}>
      <Pillars
        items={[
          {
            title: en ? "Systems Engineering" : "هندسة الأنظمة",
            text: en
              ? "Rigorous engineering foundation from Al-Azhar University (91.44%)."
              : "أساس هندسي متين من جامعة الأزهر بتقدير ممتاز (91.44%).",
          },
          {
            title: en ? "Resilient Backends" : "بنى خلفية صامدة",
            text: en
              ? "Architected for high concurrency, low latency, and partial connectivity."
              : "تصميم متين للأحمال العالية، الاستجابة السريعة، وظروف الاتصال المتقطع.",
          },
          {
            title: en ? "Human-Led AI" : "قيادة بشرية للذكاء الاصطناعي",
            text: en
              ? "Disciplined AI tooling guided by human responsibility and test verification."
              : "تسخير منضبط لأدوات الذكاء الاصطناعي بمسؤولية هندسية وتدقيق اختباري شامل.",
          },
        ]}
      />
    </PageHeader>
  );
}
