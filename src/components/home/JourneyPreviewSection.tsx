"use client";

import React from "react";
import { journeyEntries } from "@/data/journey";
import { useLanguage } from "@/i18n";
import { localizePath } from "@/lib/navigation";
import { commaDash } from "@/lib/utils";
import { Container } from "../ui/Container";
import { SectionHeading } from "../ui/SectionHeading";
import { TextLink } from "../ui/TextLink";
import { EducationPreview } from "./EducationPreview";

export function JourneyPreviewSection() {
  const { t, l, locale } = useLanguage();
  // The degree has its own block on the other side.
  const entries = journeyEntries.filter((entry) => entry.type !== "education");

  return (
    <section id="journey" aria-labelledby="journey-heading" className="scroll-mt-24 pt-[88px] lg:pt-36">
      <Container>
        <SectionHeading id="journey-heading" className="mb-8 max-w-[760px] lg:mb-[52px]">
          {t.journey.sectionTitle}
        </SectionHeading>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-[72px]">
          <EducationPreview />
          <div>
            <ul>
              {entries.map((entry) => (
                <li key={entry.id} className="border-t border-border-subtle py-5">
                  <h3 className="font-display text-[19px] font-semibold leading-[1.4] text-ivory lg:text-[21px]">
                    {commaDash(l(entry.title), locale)}
                  </h3>
                  <p className="mt-1 leading-[1.7] text-sand">
                    {l(entry.organization)}
                    {/* Only real dates; other entries say what kind of work it was. */}
                    {/\d/.test(l(entry.period)) && `${locale === "ar" ? "، " : ", "}${l(entry.period)}`}
                  </p>
                </li>
              ))}
            </ul>
            <div className="mt-3.5">
              <TextLink href={localizePath("/about", locale)}>{t.journey.viewFullStory}</TextLink>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
