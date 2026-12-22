"use client";

import React from "react";
import { useLanguage } from "@/i18n";
import { commaDash } from "@/lib/utils";
import { AboutSection } from "./AboutSection";

export function AcademicCredentialsSection() {
  const { t, locale } = useLanguage();
  const comma = locale === "ar" ? "، " : ", ";

  return (
    <AboutSection
      id="academic-credentials-heading"
      title={
        locale === "en"
          ? "University Engineering Degree & Academic Standing"
          : "الدرجة الهندسية الجامعية والتفوق الأكاديمي"
      }
      lead={
        locale === "en"
          ? "Formal engineering education grounded in rigorous computer systems architecture and verified academic excellence."
          : "تعليم هندسي أكاديمي راسخ في معمارية أنظمة الحاسوب وتفوق علمي موثق."
      }
    >
      <div className="rounded-[18px] bg-graphite-elevated px-5 py-7 lg:rounded-3xl lg:px-12 lg:py-11">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
          <h3 className="font-display text-[26px] font-bold leading-[1.3] text-balance text-ivory lg:text-[34px]">
            {t.about.degreeTitle}
          </h3>
          <p className="font-display text-[23px] font-bold text-champagne-bright lg:text-[28px]">
            {commaDash(t.about.gradeValue, locale)}
          </p>
        </div>
        <p className="mt-2 text-[17px] leading-[1.7] text-ivory">
          {t.about.universityName}
          {comma}
          {t.about.facultyName}
        </p>
        <div className="mt-7 max-w-[760px] border-t border-border-subtle pt-6">
          <h4 className="font-semibold text-champagne-bright">{t.about.curriculumTitle}</h4>
          <p className="mt-2 leading-[1.7] text-sand">{t.about.curriculumDescription}</p>
        </div>
      </div>

      <div className="mt-9 border-t border-border-subtle pt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
          <h3 className="font-display text-[19px] font-semibold leading-[1.4] text-ivory lg:text-[21px]">
            {commaDash(t.about.tawjihiTitle, locale)}
          </h3>
          <p className="font-display text-[19px] font-semibold text-ivory lg:text-[21px]">{t.about.tawjihiScore}</p>
        </div>
        <p className="mt-1.5 leading-[1.7] text-sand">{t.about.tawjihiContext}</p>
      </div>
    </AboutSection>
  );
}
