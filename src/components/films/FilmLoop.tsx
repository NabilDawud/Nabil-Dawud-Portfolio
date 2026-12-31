"use client";

import React, { useEffect, useRef, useState } from "react";
import type { FilmProject } from "@/data/types";
import { useLanguage } from "@/i18n";
import { filmUrl, savesData, unload } from "@/lib/films";
import { loops, REST_MS, type Loop } from "./loops";

/** Where the light opens by scrolling; the same as in light.css. */
const SCROLL_LIGHT = "(hover: none), (max-width: 1023px)";

const wantsStillness = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || savesData();

/**
 * The silent loop of a card. It lies inside the light and plays while the
 * light is open: under the pointer, with the keyboard, or near the middle of
 * a phone's screen. Until its first picture is ready, the cover is seen.
 */
export function FilmLoop({ project }: { project: FilmProject }) {
  const { locale } = useLanguage();
  const video = useRef<HTMLVideoElement>(null);
  const [isLit, setIsLit] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const src = filmUrl(project, locale, "loop");

  useEffect(() => {
    const film = video.current;
    const tile = film?.closest(".tile");
    if (!film || !tile) return;

    const loop: Loop = {
      play() {
        if (wantsStillness()) return;
        if (!film.hasAttribute("src")) film.src = src;
        // An iPhone that saves its battery refuses; then the cover stays.
        film.play().catch(() => {});
      },
      pause() {
        film.pause();
        setIsPlaying(false);
      },
    };

    // On a slow line, a film that opens needs all of it. What is complete is kept.
    const leaveTheLine = loops.whenHeld(() => {
      const { buffered, duration } = film;
      const isComplete = buffered.length > 0 && buffered.end(buffered.length - 1) > duration - 0.5;
      if (film.hasAttribute("src") && !isComplete) unload(film);
    });

    // What keeps the light of this card open right now.
    const reasons = new Set<"pointer" | "keyboard" | "scroll">();
    const light = (reason: "pointer" | "keyboard" | "scroll", on: boolean) => {
      if (reasons.has(reason) === on) return;
      if (on) reasons.add(reason);
      else reasons.delete(reason);
      setIsLit(reasons.size > 0 && !wantsStillness());
      if (reasons.size === 0) loops.leave(loop);
      else loops.want(loop, reasons.has("pointer") || reasons.has("keyboard"));
    };

    const controller = new AbortController();
    const { signal } = controller;
    let timer = 0;
    const enter = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => light("pointer", true), REST_MS);
    };
    tile.addEventListener("pointerenter", (event) => (event as PointerEvent).pointerType !== "touch" && enter(), { signal });
    tile.addEventListener(
      "pointerleave",
      () => {
        clearTimeout(timer);
        light("pointer", false);
      },
      { signal }
    );
    tile.addEventListener("focusin", () => light("keyboard", tile.querySelector(":focus-visible") !== null), { signal });
    tile.addEventListener(
      "focusout",
      (event) => {
        if (!tile.contains((event as FocusEvent).relatedTarget as Node | null)) light("keyboard", false);
      },
      { signal }
    );
    film.addEventListener("playing", () => setIsPlaying(true), { signal });
    film.addEventListener("ended", () => loops.ended(loop), { signal });

    const middle = new IntersectionObserver(
      (entries) => light("scroll", entries[entries.length - 1].isIntersecting && window.matchMedia(SCROLL_LIGHT).matches),
      { rootMargin: "-35% 0px" }
    );
    middle.observe(film);
    // The pointer may have been there before the page was ready.
    if (tile.matches(":hover") && window.matchMedia("(hover: hover)").matches) enter();

    return () => {
      controller.abort();
      middle.disconnect();
      clearTimeout(timer);
      loops.leave(loop);
      leaveTheLine();
      unload(film);
    };
  }, [src]);

  return (
    <video
      ref={video}
      muted
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
      data-lit={isLit || undefined}
      data-playing={isPlaying || undefined}
      className="film-loop"
    />
  );
}
