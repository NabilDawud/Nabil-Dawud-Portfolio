"use client";

import React from "react";
import type { Project } from "@/data/types";
import { useLanguage } from "@/i18n";
import { Container } from "../../ui/Container";
import { Awning } from "../art/Awning";
import { Screens } from "../Screens";
import { OrderDemo } from "./OrderDemo";

/** The shop front: why it exists, how it looks, and one order to run. */
export function StorefrontDemo({ project }: { project: Project }) {
  const { t, l } = useLanguage();

  return (
    <div>
      <div className="[container-type:inline-size]">
        <Awning wide />
      </div>
      <div className="-mt-5 bg-linear-to-b from-awning-dark via-graphite-card via-30% to-obsidian pt-14 lg:-mt-10 lg:pt-28">
        <Container>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[5fr_7fr] lg:gap-14">
            <section aria-labelledby="problem-heading">
              <h2 id="problem-heading" className="font-display text-[25px] font-bold leading-[1.3] text-ivory lg:text-[32px]">
                {t.projects.caseStudy.problemTitle}
              </h2>
              <p className="mt-4 text-lg leading-[1.7] text-sand">{l(project.problem)}</p>
            </section>
            <Screens project={project} />
          </div>
          <div className="mt-14 lg:mt-24">
            <OrderDemo />
          </div>
        </Container>
      </div>
    </div>
  );
}
