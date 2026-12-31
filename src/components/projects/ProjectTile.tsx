"use client";

import React from "react";
import Link from "next/link";
import type { Project } from "@/data/types";
import type { ProjectSignals } from "@/lib/github/signals";
import { useLanguage } from "@/i18n";
import { hasFilm } from "@/lib/films";
import { localizePath } from "@/lib/navigation";
import { cn, commaDash } from "@/lib/utils";
import { LoopButton, WatchFilm } from "../films";
import { ProjectArt, hasArt } from "./art/ProjectArt";
import { SignalChips } from "./ProjectSignals";

interface ProjectTileProps {
  project: Project;
  /** Size of the project's name. */
  size?: "large" | "medium";
  /** Heading level that fits the page outline. */
  as?: "h2" | "h3";
  /** Directory filter to come back to. */
  fromFilter?: string;
  signals?: ProjectSignals | null;
  sizes?: string;
  className?: string;
}

/** Bring the light to where the pointer enters, then let CSS open it. */
function lightAt(event: React.PointerEvent<HTMLElement>) {
  const lamp = event.currentTarget.querySelector<HTMLElement>(".lamp");
  if (!lamp || event.pointerType === "touch") return;
  const box = lamp.getBoundingClientRect();
  const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));
  lamp.style.setProperty("--x", `${clamp(event.clientX - box.left, box.width)}px`);
  lamp.style.setProperty("--y", `${clamp(event.clientY - box.top, box.height)}px`);
}

function lightBack(event: React.PointerEvent<HTMLElement>) {
  const lamp = event.currentTarget.querySelector<HTMLElement>(".lamp");
  lamp?.style.removeProperty("--x");
  lamp?.style.removeProperty("--y");
}

export function ProjectTile({
  project,
  size = "medium",
  as: Heading = "h3",
  fromFilter,
  signals,
  sizes = "(min-width: 1024px) 600px, 100vw",
  className,
}: ProjectTileProps) {
  const { t, l, locale } = useLanguage();
  const large = size === "large";
  const query = fromFilter && fromFilter !== "all" ? `?from=${encodeURIComponent(fromFilter)}` : "";
  const href = localizePath(`/projects/${project.slug}${query}`, locale);
  const main = "narrow:basis-full wide:me-auto";
  const small =
    "relative z-2 inline-flex min-h-11 items-center text-[15px] text-sand underline decoration-edge underline-offset-[5px] hover:text-ivory";

  return (
    <article
      className={cn("tile relative flex flex-col", className)}
      onPointerEnter={lightAt}
      onPointerLeave={lightBack}
    >
      <ProjectArt
        project={project}
        sizes={sizes}
        loop
        className="lg:h-[min(344px,27vw)]"
      />
      <div
        className={cn(
          "flex flex-1 flex-col",
          hasArt(project) ? "pt-[18px] lg:pt-6" : "border-t border-border-subtle pt-[22px] lg:pt-7"
        )}
      >
        <Heading
          className={cn(
            "font-display font-bold text-balance text-ivory",
            large
              ? "text-[30px] leading-tight sm:max-md:text-[40px] lg:text-[40px] xl:text-5xl xl:leading-[1.2]"
              : "text-[28px] leading-tight wide:text-[32px]",
            locale === "ar" && "leading-[1.4] xl:leading-[1.4]"
          )}
        >
          <Link href={href} className="tile-open">
            {l(project.title)}
          </Link>
        </Heading>
        {hasFilm(project) && <LoopButton className="absolute end-1.5 top-1.5 z-2 lg:end-2.5 lg:top-2.5" />}
        <p className="mt-2 text-base leading-[1.55] text-pretty text-ivory/85 lg:mt-2.5 lg:text-[17px]">{l(project.tagline)}</p>
        <p className="mt-2 text-[15px] leading-[1.55] text-sand">
          {commaDash(l(project.role), locale)}
          {project.team && `${locale === "ar" ? "، " : ", "}${t.projects.withTeam}`}
        </p>
        <SignalChips signals={signals} variant="compact" className="mt-3" />
        <div className="mt-auto flex flex-wrap items-center gap-x-[22px] pt-2 lg:pt-3.5">
          {hasFilm(project) ? (
            <div className={main}>
              <WatchFilm project={project} href={href} />
            </div>
          ) : (
            <span
              aria-hidden="true"
              className={cn("tile-cue inline-flex min-h-11 items-center text-[17px] font-semibold text-champagne-bright lg:text-lg", main)}
            >
              {t.projects.readCase}
            </span>
          )}
          {project.links.liveDemo && (
            <a href={project.links.liveDemo} target="_blank" rel="noopener noreferrer" className={small}>
              {t.projects.liveDemo}
            </a>
          )}
          {project.links.github && (
            <a href={project.links.github} target="_blank" rel="noopener noreferrer" className={small}>
              {t.projects.code}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
