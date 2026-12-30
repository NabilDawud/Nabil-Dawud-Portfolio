"use client";

import React from "react";
import { Play } from "lucide-react";
import type { FilmProject } from "@/data/types";
import { useLanguage } from "@/i18n";
import { filmLength } from "@/lib/films";
import { cn } from "@/lib/utils";

interface WatchLinkProps {
  project: FilmProject;
  /** Called while the press is being handled, so that a film may start with sound. */
  onWatch: () => void;
  className?: string;
}

/**
 * "Watch the video · 2:01". It is a link to YouTube that plays the film here
 * instead, so it also works before the scripts arrive, and Ctrl opens a tab.
 */
export function WatchLink({ project, onWatch, className }: WatchLinkProps) {
  const { t, locale } = useLanguage();
  const youtube = project.film.youtube[locale];
  const look = cn(
    "group/watch inline-flex min-h-11 cursor-pointer items-center gap-3 text-[17px] font-semibold text-champagne-bright lg:text-lg",
    className
  );
  const label = (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-full border border-champagne transition-colors group-hover/watch:bg-champagne group-hover/watch:text-obsidian">
        <Play aria-hidden="true" className="size-4 translate-x-px" fill="currentColor" strokeWidth={0} />
      </span>
      <span>
        {t.projects.film.watch}
        <span className="font-normal text-sand">
          {" · "}
          <bdi>{filmLength(project.film.seconds[locale])}</bdi>
        </span>
      </span>
    </>
  );

  if (!youtube) {
    return (
      <button type="button" onClick={onWatch} className={look}>
        {label}
      </button>
    );
  }
  return (
    <a
      href={youtube}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onWatch();
      }}
      className={look}
    >
      {label}
    </a>
  );
}
