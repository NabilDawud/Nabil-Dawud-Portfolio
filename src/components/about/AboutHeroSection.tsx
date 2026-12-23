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
            title: en ? "Systems Engineering" : "أساس هندسي",
            text: en
              ? "A Computer Systems Engineering degree from Al-Azhar University (91.44%)."
              : "هندسة أنظمة الحاسوب من جامعة الأزهر، بتقدير ممتاز (91.44%).",
          },
          {
            title: en ? "Resilient Backends" : "أنظمة خلفية تصمد",
            text: en
              ? "Clear layers, careful data, and a plan for weak connections from day one."
              : "طبقات واضحة، وبيانات دقيقة، وحساب لضعف الاتصال من اليوم الأول.",
          },
          {
            title: en ? "Human-Led AI" : "الذكاء الاصطناعي أداة",
            text: en
              ? "Disciplined AI tooling guided by human responsibility and test verification."
              : "يسرّع العمل، وتبقى القرارات والاختبارات والمراجعة مسؤوليتي.",
          },
        ]}
      />
    </PageHeader>
  );
}
