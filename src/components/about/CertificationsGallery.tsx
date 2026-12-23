"use client";

import React, { useState } from "react";
import { Picture } from "@/components/ui/Picture";
import { getAllCertifications, getCertificateSlides, slideKey } from "@/data/certifications-helpers";
import { Certification } from "@/data/types";
import { useLanguage } from "@/i18n";
import { fill } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { TextLink } from "@/components/ui/TextLink";
import { AboutSection } from "./AboutSection";
import { CertificateLightbox } from "./CertificateLightbox";
import { CertificateSlider } from "./CertificateSlider";

const slides = getCertificateSlides();

interface CertificateCardProps {
  cert: Certification;
  openKey: string | undefined;
  onOpen: (key: string) => void;
}

function CertificateCard({ cert, openKey, onOpen }: CertificateCardProps) {
  const { l, t, isRTL } = useLanguage();
  const [part, setPart] = useState(0);
  const { parts, totalParts } = cert;
  const key = slideKey(cert.id, parts && part);

  const facts = [
    cert.verified && (isRTL ? "موثّقة" : "Verified"),
    parts &&
      (totalParts
        ? fill(t.about.coursesCompleted, { count: parts.length, total: totalParts })
        : fill(t.about.certificateCount, { count: parts.length })),
    cert.hours && `${cert.hours} ${isRTL ? "ساعة" : "Hours"}`,
    cert.grade && l(cert.grade),
    cert.dateRange && l(cert.dateRange),
  ].filter(Boolean) as string[];

  return (
    <li className="flex min-w-0 flex-col rounded-[18px] bg-graphite-elevated p-6 lg:p-8">
      {parts ? (
        <CertificateSlider label={l(cert.title)} parts={parts} index={part} onIndexChange={setPart} />
      ) : (
        cert.image && (
          <Picture
            src={cert.image}
            alt=""
            width={1100}
            height={780}
            sizes="(min-width: 768px) 520px, 90vw"
            className="mb-6 aspect-[7/5] w-full rounded-[14px] object-cover object-top"
          />
        )
      )}
      <h3 className="font-display text-[23px] font-semibold leading-[1.35] text-balance text-ivory">{l(cert.title)}</h3>
      <p className="mt-1.5 leading-[1.6] text-ivory/85">{l(cert.issuer)}</p>
      {cert.trainingCenter && (
        <p className="leading-[1.6] text-sand">
          {isRTL ? "مركز التدريب: " : "Training Center: "}
          {l(cert.trainingCenter)}
        </p>
      )}
      <ul className="mb-6 mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[15px] leading-[1.6] text-champagne-bright">
        {facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
      <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button
          id={`btn-cert-${cert.id}`}
          onClick={() => onOpen(key)}
          aria-haspopup="dialog"
          aria-expanded={openKey === key}
          variant="outline"
          className="min-h-[50px] rounded-xl px-[22px] text-base"
        >
          {t.about.viewCertificate}
        </Button>
        {cert.verifyUrl && <TextLink href={cert.verifyUrl}>{t.about.verifyCertificate}</TextLink>}
      </div>
    </li>
  );
}

export function CertificationsGallery() {
  const { t } = useLanguage();
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      <AboutSection
        id="certifications-heading"
        title={t.about.certificationsTitle}
        lead={t.about.certificationsSubtitle}
      >
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-9">
          {getAllCertifications().map((cert) => (
            <CertificateCard
              key={cert.id}
              cert={cert}
              openKey={open === null ? undefined : slides[open].key}
              onOpen={(key) => setOpen(slides.findIndex((slide) => slide.key === key))}
            />
          ))}
        </ul>
      </AboutSection>

      <CertificateLightbox slides={slides} index={open} onIndexChange={setOpen} onClose={() => setOpen(null)} />
    </>
  );
}
