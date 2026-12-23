"use client";

import React from "react";
import { journeyEntries } from "@/data/journey";
import { useLanguage } from "@/i18n";
import { commaDash } from "@/lib/utils";
import { AboutSection } from "./AboutSection";

/** Everything in content/journey.json. The home page shows only the names. */
export function JourneySection() {
  const { t, l, locale } = useLanguage();
  const comma = locale === "ar" ? "، " : ", ";

  return (
    <AboutSection id="journey-heading" title={t.journey.sectionTitle} lead={t.journey.sectionSubtitle}>
      <ul>
        {journeyEntries.map((entry) => (
          <li
            key={entry.id}
            className="grid grid-cols-1 gap-x-14 gap-y-4 border-t border-border-subtle py-7 lg:grid-cols-[4fr_8fr] lg:py-9"
          >
            <div>
              <h3 className="font-display text-[19px] font-semibold leading-[1.4] text-balance text-ivory lg:text-[21px]">
                {commaDash(l(entry.title), locale)}
              </h3>
              <p className="mt-2 max-w-[440px] leading-[1.7] text-sand">{l(entry.organization)}</p>
              <p className="leading-[1.7] text-sand">
                {t.journey.types[entry.type]}
                {comma}
                {l(entry.location)}
              </p>
              {/* Only real dates; other entries say what kind of work it was. */}
              {/\d/.test(l(entry.period)) && <p className="leading-[1.7] text-champagne-bright">{l(entry.period)}</p>}
            </div>
            <div className="max-w-[760px]">
              <p className="text-lg leading-[1.7] text-ivory">{l(entry.description)}</p>
              <ul className="mt-4 list-disc space-y-2 ps-5 leading-[1.7] text-sand marker:text-champagne">
                {l(entry.highlights).map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
              {entry.disclaimer && <p className="mt-4 text-[15px] leading-[1.7] text-sand">{l(entry.disclaimer)}</p>}
            </div>
          </li>
        ))}
      </ul>
    </AboutSection>
  );
}
