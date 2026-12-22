"use client";

import React, { useState, useCallback } from "react";
import Image from "next/image";
import { getAllCertifications, getAdjacentCertification } from "@/data/certifications-helpers";
import { Certification } from "@/data/types";
import { useLanguage } from "@/i18n";
import { Button } from "@/components/ui/Button";
import { AboutSection } from "./AboutSection";
import { CertificateLightbox } from "./CertificateLightbox";

export function CertificationsGallery() {
  const { l, t, isRTL } = useLanguage();
  const certifications = getAllCertifications();

  const [selectedCert, setSelectedCert] = useState<Certification | null>(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const handleOpenLightbox = useCallback((cert: Certification) => {
    setSelectedCert(cert);
    setIsLightboxOpen(true);
  }, []);

  const handleCloseLightbox = useCallback(() => {
    setIsLightboxOpen(false);
  }, []);

  const handlePrev = useCallback(() => {
    setSelectedCert((prev) => {
      if (!prev) return null;
      const adj = getAdjacentCertification(prev.id);
      return adj ? adj.prev : prev;
    });
  }, []);

  const handleNext = useCallback(() => {
    setSelectedCert((prev) => {
      if (!prev) return null;
      const adj = getAdjacentCertification(prev.id);
      return adj ? adj.next : prev;
    });
  }, []);

  return (
    <>
      <AboutSection
        id="certifications-heading"
        title={t.about.certificationsTitle}
        lead={t.about.certificationsSubtitle}
      >
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-9">
          {certifications.map((cert) => {
            const facts = [
              cert.verified && (isRTL ? "معتمد" : "Verified"),
              cert.hours && `${cert.hours} ${isRTL ? "ساعة" : "Hours"}`,
              cert.grade && l(cert.grade),
              cert.dateRange && l(cert.dateRange),
            ].filter(Boolean) as string[];
            return (
              <li key={cert.id} className="flex flex-col rounded-[18px] bg-graphite-elevated p-6 lg:p-8">
                {cert.image && (
                  <Image
                    src={cert.image}
                    alt=""
                    width={1100}
                    height={780}
                    sizes="(min-width: 768px) 520px, 90vw"
                    className="mb-6 aspect-[7/5] w-full rounded-[14px] object-cover object-top"
                  />
                )}
                <h3 className="font-display text-[23px] font-semibold leading-[1.35] text-balance text-ivory">
                  {l(cert.title)}
                </h3>
                <p className="mt-1.5 leading-[1.6] text-ivory/85">{l(cert.issuer)}</p>
                {cert.trainingCenter && (
                  <p className="leading-[1.6] text-sand">
                    {isRTL ? "الجهة المنفذة: " : "Training Center: "}
                    {l(cert.trainingCenter)}
                  </p>
                )}
                <ul className="mb-6 mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[15px] leading-[1.6] text-champagne-bright">
                  {facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>
                <Button
                  id={`btn-cert-${cert.id}`}
                  onClick={() => handleOpenLightbox(cert)}
                  aria-haspopup="dialog"
                  aria-expanded={isLightboxOpen && selectedCert?.id === cert.id}
                  variant="outline"
                  className="mt-auto min-h-[50px] self-start rounded-xl px-[22px] text-base"
                >
                  {t.about.viewCertificate}
                </Button>
              </li>
            );
          })}
        </ul>
      </AboutSection>

      {/* Accessible Certificate Lightbox Modal */}
      <CertificateLightbox
        certification={selectedCert}
        isOpen={isLightboxOpen}
        onClose={handleCloseLightbox}
        onPrev={handlePrev}
        onNext={handleNext}
      />
    </>
  );
}
