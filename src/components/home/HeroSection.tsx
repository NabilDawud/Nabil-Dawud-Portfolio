"use client";

import React from "react";
import { useLanguage } from "@/i18n";
import { PortraitStage, useSpotlight } from "../light";
import { Button } from "../ui/Button";

export function HeroSection() {
  const { t, isRTL } = useLanguage();
  const { spotRef, stageRef, portraitRef, handlers } = useSpotlight(isRTL);

  return (
    <section aria-labelledby="hero-heading" className="hero">
      <div ref={spotRef} className="spot" {...handlers}>
        <PortraitStage stageRef={stageRef} portraitRef={portraitRef} />

        <div className="hero-metal">
          <div className="hero-copy">
            <p className="flex items-center gap-2.5 text-base text-ivory">
              <span aria-hidden="true" className="size-[9px] rounded-full bg-teal" />
              {t.hero.availableBadge}
            </p>
            <h1 id="hero-heading" className="hero-title font-display font-bold text-balance">
              <span className="block">{t.hero.headlineLead}</span>
              <span className="block">{t.hero.headlineAccent}</span>
            </h1>
            <p className="max-w-[440px] text-lg leading-[1.55] text-ivory lg:text-[21px]">{t.hero.supportingText}</p>
            <div className="flex flex-wrap gap-3">
              <Button href="#selected-work" variant="primary" size="lg">
                {t.hero.exploreWork}
              </Button>
              <Button
                onClick={() => window.dispatchEvent(new CustomEvent("open-cv-request"))}
                variant="outline"
                size="lg"
              >
                {t.hero.requestCv}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
