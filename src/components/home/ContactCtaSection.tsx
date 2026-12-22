"use client";

import React from "react";
import { useLanguage } from "@/i18n";
import { FloorLight } from "../light";
import { Button } from "../ui/Button";
import { Container } from "../ui/Container";
import { SectionHeading } from "../ui/SectionHeading";

export function ContactCtaSection() {
  const { t } = useLanguage();

  return (
    <section aria-labelledby="contact-cta-heading" className="relative mt-10 overflow-clip pb-[210px] pt-[72px] lg:mt-16 lg:py-[150px]">
      <FloorLight />
      <Container className="relative">
        <div className="lg:max-w-[700px]">
          <SectionHeading
            id="contact-cta-heading"
            className="text-[40px] leading-[1.08] tracking-[-0.035em] text-champagne-bright md:text-[68px] rtl:text-[36px] rtl:leading-[1.4] rtl:md:text-[58px]"
          >
            {t.contact.ctaTitle}
          </SectionHeading>
          <p className="mt-5 max-w-[480px] text-lg leading-[1.7] text-ivory">{t.contact.ctaText}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/contact" variant="primary" size="lg">
              {t.contact.ctaButton}
            </Button>
            <Button onClick={() => window.dispatchEvent(new CustomEvent("open-cv-request"))} variant="outline" size="lg">
              {t.nav.requestCv}
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
