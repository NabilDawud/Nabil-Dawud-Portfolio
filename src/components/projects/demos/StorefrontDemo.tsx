"use client";

import React from "react";
import type { Project } from "@/data/types";
import { useLanguage } from "@/i18n";
import { Container } from "../../ui/Container";
import { Awning } from "../art/Awning";
import { PhoneFrame } from "../art/PhoneFrame";
import { screenFor } from "../art/ProjectArt";
import { OrderDemo } from "./OrderDemo";

/** The shop front: why it exists, how it looks on a phone, and one bag to sell. */
export function StorefrontDemo({ project }: { project: Project }) {
  const { t, l, locale } = useLanguage();

  return (
    <div>
      <div className="[container-type:inline-size]">
        <Awning />
      </div>
      <div className="-mt-5 bg-linear-to-b from-awning-dark via-graphite-card via-30% to-obsidian pt-14 lg:-mt-10 lg:pt-28">
        <Container>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[7fr_5fr] lg:gap-14">
            <section aria-labelledby="problem-heading">
              <h2 id="problem-heading" className="font-display text-[25px] font-bold leading-[1.3] text-ivory lg:text-[32px]">
                {t.projects.caseStudy.problemTitle}
              </h2>
              <p className="mt-4 text-lg leading-[1.7] text-sand lg:text-[21px]">{l(project.problem)}</p>
            </section>
            {project.phone && (
              <PhoneFrame
                src={screenFor(project.phone, locale).src}
                alt={l(project.phone.alt)}
                sizes="300px"
                className="mx-auto w-[260px] lg:w-[300px]"
              />
            )}
          </div>
          <div className="mt-14 lg:mt-24">
            <OrderDemo />
          </div>
        </Container>
      </div>
    </div>
  );
}
