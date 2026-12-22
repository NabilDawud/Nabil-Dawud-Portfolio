"use client";

import React from "react";
import { useLanguage } from "@/i18n";
import { Button } from "../ui/Button";
import { Container } from "../ui/Container";

/** The lamp looks for the page, and finds an empty wall: its light is the 0 of 404. */
export function NotFoundView() {
  const { t } = useLanguage();

  return (
    <main className="flex w-full flex-1 flex-col">
      <section aria-labelledby="missing-heading" className="missing">
        <div aria-hidden="true" className="missing-stage">
          <div className="layer spill" />
          <div className="layer ray" />
          <div className="layer pool" />
          <div className="layer grain" />
          <div className="layer missing-digits font-bold">
            <span>4</span>
            <span>4</span>
          </div>
        </div>
        <Container className="relative">
          <h1
            id="missing-heading"
            className="font-display text-[34px] font-bold tracking-[-0.03em] text-balance text-champagne-bright md:text-[52px] rtl:text-[32px] rtl:tracking-normal rtl:md:text-[46px] leading-[1.1] rtl:leading-[1.4]"
          >
            {t.missing.title}
          </h1>
          <p className="mt-4 max-w-[520px] text-lg leading-[1.6] text-ivory">{t.missing.text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/projects" variant="primary" size="lg">
              {t.missing.projects}
            </Button>
            <Button href="/" variant="outline" size="lg">
              {t.missing.home}
            </Button>
          </div>
        </Container>
      </section>
    </main>
  );
}
