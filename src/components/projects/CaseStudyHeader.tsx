"use client";

import React from "react";
import type { Project } from "@/data/types";
import { getSafeBackUrl } from "@/data/projects-helpers";
import { useLanguage } from "@/i18n";
import type { ProjectSignals } from "@/lib/github/signals";
import { hasFilm } from "@/lib/films";
import { localizePath } from "@/lib/navigation";
import { commaDash } from "@/lib/utils";
import { WatchLink } from "../films";
import { Beam } from "../light";
import { Button } from "../ui/Button";
import { Container } from "../ui/Container";
import { TextLink } from "../ui/TextLink";
import { SignalChips } from "./ProjectSignals";

interface CaseStudyHeaderProps {
  project: Project;
  fromParam: string | null;
  signals?: ProjectSignals | null;
  /** Starts the film on the page, for a project that has one. */
  onWatch: () => void;
}

const STATUS_KEYS = {
  "verified-production": "verifiedProduction",
  "verified-demo": "verifiedDemo",
  "verified-code": "verifiedCode",
  "pending-verification": "pendingVerification",
  provisional: "provisional",
} as const;

export function CaseStudyHeader({ project, fromParam, signals, onWatch }: CaseStudyHeaderProps) {
  const { t, l, locale } = useLanguage();
  const { liveDemo, github, cicd } = project.links;
  const title = l(project.title);
  // Short names fill the stage; long ones still have to fit in a few lines.
  const scale =
    title.length <= 10
      ? "text-[clamp(56px,16cqw,148px)]"
      : title.length <= 20
        ? "text-[clamp(44px,10cqw,104px)]"
        : "text-[clamp(38px,6.6cqw,76px)]";

  return (
    <header className="page-head relative overflow-clip pb-10 lg:pb-12">
      <Beam />
      <Container className="relative [container-type:inline-size]">
        <TextLink href={localizePath(getSafeBackUrl(fromParam), locale)}>{t.projects.caseStudy.backToProjects}</TextLink>
        {/* On a wide screen the role stands beside the name, so that what comes next is seen earlier. */}
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_330px] lg:items-end lg:gap-x-14">
          <div>
            <h1
              className={`mt-[18px] font-display font-bold leading-[1.02] tracking-[-0.035em] text-balance text-champagne-bright lg:mt-5 rtl:leading-[1.35] rtl:tracking-normal rtl:sm:mt-7 rtl:lg:mt-9 ${scale}`}
            >
              {title}
            </h1>
            <p className="mt-4 max-w-[720px] text-[21px] leading-[1.45] text-pretty text-ivory lg:mt-[22px] lg:text-[28px]">
              {l(project.tagline)}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
              {liveDemo && (
                <Button href={liveDemo} external variant="primary" size="lg">
                  {t.projects.liveDemo}
                </Button>
              )}
              {hasFilm(project) && <WatchLink project={project} onWatch={onWatch} />}
              {github && <TextLink href={github}>{t.projects.code}</TextLink>}
              {cicd && <TextLink href={cicd}>{t.projects.checks}</TextLink>}
              {!github && <p className="text-sand">{t.projects.repoPrivate}</p>}
            </div>
          </div>

          <div className="mt-8 lg:mt-0">
            <p className="max-w-[560px] leading-[1.7] text-ivory lg:text-sand">
              {commaDash(l(project.role), locale)}
              <br />
              {l(project.ownership)}
            </p>
            <SignalChips
              signals={signals}
              className="mt-3"
              lead={signals?.demo ? undefined : t.projects.status[STATUS_KEYS[project.status]]}
            />
          </div>
        </div>
      </Container>
    </header>
  );
}
