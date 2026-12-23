"use client";

import React, { useState } from "react";
import { Picture } from "@/components/ui/Picture";
import { education } from "@/data/education";
import type { CertificateSlide } from "@/data/certifications-helpers";
import { useLanguage } from "@/i18n";
import { cn, commaDash } from "@/lib/utils";
import { AboutSection } from "./AboutSection";
import { CertificateLightbox } from "./CertificateLightbox";

interface PaperProps {
  src: string;
  label: string;
  size: { width: number; height: number };
  isOpen: boolean;
  onOpen: () => void;
  className?: string;
}

/** A scan that opens in the viewer. */
function Paper({ src, label, size, isOpen, onOpen, className }: PaperProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      className={cn(
        "block cursor-pointer overflow-hidden rounded-[14px] outline-1 outline-transparent transition-[outline-color] duration-200 hover:outline-champagne",
        className
      )}
    >
      <Picture src={src} alt="" {...size} sizes="(min-width: 1024px) 320px, 80vw" className="h-auto w-full" />
    </button>
  );
}

export function AcademicCredentialsSection() {
  const { t, l, locale } = useLanguage();
  const [open, setOpen] = useState<number | null>(null);
  const comma = locale === "ar" ? "، " : ", ";
  const tawjihi = education.tawjihiHighlight;

  const slides: CertificateSlide[] = [
    {
      key: "degree",
      title: education.degree,
      issuer: education.institution,
      image: l(education.document),
      verified: true,
    },
  ];
  if (tawjihi) {
    slides.push({
      key: "tawjihi",
      title: tawjihi.title,
      issuer: { en: "Ministry of Education and Higher Education", ar: "وزارة التربية والتعليم العالي" },
      image: tawjihi.document,
      verified: true,
    });
  }

  return (
    <>
      <AboutSection
        id="academic-credentials-heading"
        title={
          locale === "en"
            ? "University Engineering Degree & Academic Standing"
            : "أساس أكاديمي قوي"
        }
        lead={
          locale === "en"
            ? "Formal engineering education grounded in rigorous computer systems architecture and verified academic excellence."
            : "درست هندسة أنظمة الحاسوب وتخرّجت بتقدير ممتاز. افتح أي شهادة لترى الوثيقة."
        }
      >
        <div className="grid gap-8 rounded-[18px] bg-graphite-elevated px-5 py-7 lg:grid-cols-[1fr_250px] lg:gap-14 lg:rounded-3xl lg:px-12 lg:py-11">
          <div>
            <h3 className="font-display text-[26px] font-bold leading-[1.3] text-balance text-ivory lg:text-[34px]">
              {t.about.degreeTitle}
            </h3>
            <p className="mt-1 font-display text-[23px] font-bold text-champagne-bright lg:text-[28px]">
              {commaDash(t.about.gradeValue, locale)}
            </p>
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
          <Paper
            src={l(education.document)}
            label={`${t.about.viewCertificate}: ${t.about.degreeTitle}`}
            size={{ width: 1240, height: 1776 }}
            isOpen={open === 0}
            onOpen={() => setOpen(0)}
            className="max-w-[250px] self-start"
          />
        </div>

        <div className="mt-9 grid gap-6 border-t border-border-subtle pt-8 lg:grid-cols-[1fr_300px] lg:gap-14 lg:pe-12">
          <div>
            <h3 className="font-display text-[19px] font-semibold leading-[1.4] text-ivory lg:text-[21px]">
              {commaDash(t.about.tawjihiTitle, locale)}
            </h3>
            <p className="font-display text-[19px] font-semibold text-champagne-bright lg:text-[21px]">
              {t.about.tawjihiScore}
            </p>
            <p className="mt-1.5 leading-[1.7] text-sand">{t.about.tawjihiContext}</p>
          </div>
          {tawjihi && (
            <Paper
              src={tawjihi.document}
              label={`${t.about.viewCertificate}: ${commaDash(t.about.tawjihiTitle, locale)}`}
              size={{ width: 1600, height: 1094 }}
              isOpen={open === 1}
              onOpen={() => setOpen(1)}
              className="max-w-[300px] self-start"
            />
          )}
        </div>
      </AboutSection>

      <CertificateLightbox slides={slides} index={open} onIndexChange={setOpen} onClose={() => setOpen(null)} />
    </>
  );
}
