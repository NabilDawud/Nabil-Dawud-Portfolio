"use client";

import React from "react";
import { useLanguage } from "@/i18n";
import { personalBrand } from "@/data";
import { TextLink } from "@/components/ui/TextLink";

const HEADING = "font-display text-[21px] font-semibold leading-[1.4] text-ivory";

export function ContactSidebar() {
  const { t, locale } = useLanguage();
  const en = locale === "en";
  const facts = [
    en ? "Gaza, Palestine" : "غزة، فلسطين",
    en ? "Timezone: Eastern European Time (UTC+2 / UTC+3)" : "المنطقة الزمنية: توقيت القدس (UTC+2 / UTC+3)",
    en
      ? "Available for remote software engineering contracts & full-time roles"
      : "متاح للعمل عن بُعد، بعقد أو بدوام كامل",
  ];

  return (
    <aside aria-label={t.contact.sidebarTitle} className="space-y-10 lg:ps-6 lg:pt-10">
      <div>
        <h2 className={HEADING}>{t.contact.profilesTitle}</h2>
        <p className="mt-2 leading-[1.7] text-sand">
          {en
            ? "See the code I publish on GitHub, connect with me on LinkedIn, or watch the videos of my projects on YouTube."
            : "شاهد الكود الذي أنشره على GitHub، أو تواصل معي على LinkedIn، أو شاهد فيديوهات مشاريعي على YouTube."}
        </p>
        <div className="mt-2 flex flex-wrap gap-x-7">
          <TextLink href={personalBrand.socials.github}>GitHub</TextLink>
          <TextLink href={personalBrand.socials.linkedin}>LinkedIn</TextLink>
          <TextLink href={personalBrand.socials.youtube}>YouTube</TextLink>
        </div>
      </div>

      <div>
        <h2 className={HEADING}>{t.contact.gazaTitle}</h2>
        <p className="mt-2 leading-[1.7] text-sand">{t.contact.gazaDescription}</p>
        <ul className="mt-5">
          {facts.map((fact) => (
            <li key={fact} className="border-t border-border-subtle py-3 leading-[1.6] text-ivory">
              {fact}
            </li>
          ))}
        </ul>
      </div>

      <p className="text-[15px] leading-[1.7] text-sand">{t.contact.privacyNote}</p>
    </aside>
  );
}
