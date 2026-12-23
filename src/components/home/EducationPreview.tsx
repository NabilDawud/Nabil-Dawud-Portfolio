"use client";

import React from "react";
import { Picture } from "@/components/ui/Picture";
import { getAllCertifications, getCertificateCover } from "@/data/certifications-helpers";
import { education } from "@/data/education";
import { useLanguage } from "@/i18n";
import { cn, commaDash } from "@/lib/utils";

/** The first certificates of the list; the About page shows them all. */
const HOME_CERTIFICATES = 4;

/** Degree and certificates. A certificate shows its scan once one is uploaded. */
export function EducationPreview() {
  const { l, locale } = useLanguage();
  const comma = locale === "ar" ? "، " : ", ";
  const shown = getAllCertifications()
    .slice(0, HOME_CERTIFICATES)
    .map((cert) => ({ ...cert, cover: getCertificateCover(cert) }));
  const scans = shown.some((cert) => cert.cover);

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="font-display text-[23px] font-semibold leading-[1.35] text-balance text-ivory lg:text-[28px]">
          {l(education.degree)}
        </h3>
        <p className="font-display text-[23px] font-bold text-champagne-bright lg:text-[28px]">
          {commaDash(l(education.grade), locale)}
        </p>
      </div>
      <p className="mt-1.5 leading-[1.7] text-sand">
        {l(education.institution)}
        {comma}
        {l(education.faculty)}
      </p>

      <ul className={cn("mt-8 grid gap-4 lg:gap-6", scans ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2")}>
        {shown.map((cert) => (
          <li key={cert.id}>
            {cert.cover && (
              <Picture
                src={cert.cover}
                alt=""
                width={700}
                height={500}
                sizes="(min-width: 1024px) 270px, 45vw"
                className="mb-3 aspect-[7/5] w-full rounded-[14px] bg-graphite-elevated object-cover object-top"
              />
            )}
            <p className="font-semibold leading-[1.6] text-ivory">{l(cert.title)}</p>
            <p className="text-[15px] leading-[1.6] text-sand">{l(cert.issuer)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
