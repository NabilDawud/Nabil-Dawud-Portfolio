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
  /** A large play sign in the middle of the picture it lies on; the whole picture can be pressed. */
  large?: boolean;
  className?: string;
}

/**
 * "Watch the video · 2:01". It is a link to YouTube that plays the film here
 * instead, so it also works before the scripts arrive, and Ctrl opens a tab.
 */
export function WatchLink({ project, onWatch, large = false, className }: WatchLinkProps) {
  const { t, locale } = useLanguage();
  const youtube = project.film.youtube[locale];
  const look = cn(
    "group/watch cursor-pointer",
    large
      ? "absolute inset-0 grid place-items-center outline-none"
      : "inline-flex min-h-11 items-center gap-3 text-[17px] font-semibold text-champagne-bright lg:text-lg",
    className
  );
  const label = (
    <>
      <span
        className={cn(
          "grid shrink-0 place-items-center rounded-full",
          large
            ? "size-[68px] bg-champagne text-obsidian shadow-[0_0_0_10px_rgb(0_0_0/0.28),0_18px_50px_rgb(0_0_0/0.55)] outline-offset-[14px] outline-teal transition-[background-color,scale] duration-300 group-hover/watch:scale-106 group-hover/watch:bg-champagne-bright group-focus-visible/watch:outline-3 lg:size-24"
            : "size-10 border border-champagne transition-colors group-hover/watch:bg-champagne group-hover/watch:text-obsidian"
        )}
      >
        <Play
          aria-hidden="true"
          className={large ? "size-7 translate-x-[7%] lg:size-10" : "size-4 translate-x-px"}
          fill="currentColor"
          strokeWidth={0}
        />
      </span>
      <span className={large ? "sr-only" : undefined}>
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
