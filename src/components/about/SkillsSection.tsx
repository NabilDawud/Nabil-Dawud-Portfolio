"use client";

import React from "react";
import { skillGroups } from "@/data/skills";
import { useLanguage } from "@/i18n";
import { cn } from "@/lib/utils";
import { AboutSection } from "./AboutSection";

/** Every skill in content/skills.json. The first group is the main one, so it is set larger. */
export function SkillsSection() {
  const { t, l, locale } = useLanguage();

  return (
    <AboutSection id="skills-heading" title={t.about.skillsTitle} lead={t.about.skillsSubtitle}>
      <ul>
        {skillGroups.map((group, i) => (
          <li
            key={group.id}
            className="grid grid-cols-1 gap-x-14 gap-y-4 border-t border-border-subtle py-7 lg:grid-cols-[4fr_8fr] lg:py-9"
          >
            <div>
              <h3
                className={cn(
                  "font-display font-semibold leading-[1.4] text-balance",
                  i === 0 ? "text-[23px] text-champagne-bright lg:text-[26px]" : "text-[19px] text-ivory lg:text-[21px]"
                )}
              >
                {l(group.title)}
              </h3>
              <p className="mt-2 max-w-[440px] leading-[1.7] text-sand">{l(group.description)}</p>
            </div>
            <p
              className={cn(
                "leading-[1.7] text-ivory",
                i === 0 ? "font-display text-[21px] font-semibold lg:text-[28px] lg:leading-[1.6]" : "text-lg lg:text-xl"
              )}
            >
              {group.skills.map((skill, n) => {
                const arabic = locale === "ar" ? skill.nameAr : undefined;
                return (
                  <React.Fragment key={skill.name}>
                    {n > 0 && (locale === "ar" ? "، " : ", ")}
                    <bdi className="sm:whitespace-nowrap" dir={arabic ? "rtl" : "ltr"}>
                      {arabic ?? skill.name}
                    </bdi>
                  </React.Fragment>
                );
              })}
            </p>
          </li>
        ))}
      </ul>
    </AboutSection>
  );
}
