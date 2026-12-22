"use client";

import React from "react";
import { useLanguage } from "@/i18n";
import { localizePath } from "@/lib/navigation";
import { TextLink } from "../ui/TextLink";
import { AboutSection } from "./AboutSection";

export function BeyondCodeSection() {
  const { t, locale } = useLanguage();

  return (
    <div className="pb-20 lg:pb-32">
      <AboutSection id="beyond-code-heading" title={t.about.beyondCodeTitle} lead={t.about.beyondCodeSubtitle}>
        <div className="max-w-[860px]">
          <h3 className="font-display text-[21px] font-semibold leading-[1.4] text-ivory lg:text-2xl">
            {locale === "en" ? "Engineering Grounded in Reality" : "هندسة منبثقة من الواقع العملي"}
          </h3>
          <p className="mt-3 text-lg leading-[1.7] text-ivory">{t.about.beyondCodeText}</p>
          <div className="mt-6">
            <TextLink href={localizePath("/projects", locale)}>
              {locale === "en" ? "Explore Case Studies" : "استعراض دراسات الحالة"}
            </TextLink>
          </div>
        </div>
      </AboutSection>
    </div>
  );
}
