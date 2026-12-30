"use client";

import React, { useEffect, useImperativeHandle, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { FilmProject, Locale } from "@/data/types";
import { getDirection, localeNames, supportedLocales, useLanguage } from "@/i18n";
import { filmSize, filmUrl } from "@/lib/films";
import { cn } from "@/lib/utils";
import { Button } from "../ui/Button";
import { TextLink } from "../ui/TextLink";
import { WatchLink } from "./WatchLink";

export interface FilmPlayerHandle {
  /** Call it while a press is being handled, or the browser refuses the sound. */
  start(): void;
}

interface FilmPlayerProps {
  project: FilmProject;
  /** The picture behind the film. */
  children: React.ReactNode;
  /** More links in the row under the film. */
  extra?: React.ReactNode;
  /** For the place of the film, which is as wide as the player and 16:9. */
  frameClassName?: string;
  className?: string;
  ref?: React.Ref<FilmPlayerHandle>;
}

/** While a film is loading, its cover is still there. */
type FilmState = "idle" | "loading" | "started" | "ended" | "failed";

/** So long a film may wait for its next pictures. Then the visitor can try again; Safari itself never says that something is wrong. */
const PATIENCE = 15_000;

/** iPhones have their own full screen for videos. */
type AppleVideo = HTMLVideoElement & { webkitDisplayingFullscreen?: boolean; webkitExitFullscreen?: () => void };

function leaveFullScreen(video: AppleVideo) {
  if (document.fullscreenElement) void document.exitFullscreen();
  else if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen?.();
}

/** What the visitor can do when the film is over. */
export function FilmEnd({ project, onAgain }: { project: FilmProject; onAgain: () => void }) {
  const { t } = useLanguage();
  const { liveDemo } = project.links;
  // Lower on the narrowest phones, where they would cover the address in the film.
  const size = "max-[359px]:h-8 lg:min-h-[54px] lg:rounded-xl lg:px-[26px] lg:text-base";
  return (
    <>
      {liveDemo && (
        <Button href={liveDemo} external className={size}>
          {t.projects.liveDemo}
        </Button>
      )}
      <Button onClick={onAgain} variant="outline" className={size}>
        {t.projects.film.again}
      </Button>
    </>
  );
}

/**
 * A film with its languages, its end and its YouTube link. Nothing is loaded
 * before start() is called. The controls are the browser's own.
 */
export function FilmPlayer({ project, children, extra, frameClassName, className, ref }: FilmPlayerProps) {
  const { t, l, locale } = useLanguage();
  const words = t.projects.film;
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  /** What the visitor can do when the film is over or gets stuck. */
  const choices = useRef<HTMLDivElement>(null);
  const waiting = useRef(0);
  /** Where the internet broke, in seconds: trying again goes on from there, also after a try that came too early. */
  const brokeAt = useRef(0);
  const [shown, setShown] = useState<Locale>(locale);
  const [state, setState] = useState<FilmState>("idle");
  const youtube = project.film.youtube[shown];
  const isRunning = state === "loading" || state === "started";
  const isCovered = state !== "started" && state !== "ended";

  const play = (language: Locale) => {
    const film = video.current;
    if (!film) return;
    if (state !== "failed" || language !== shown) brokeAt.current = 0;
    // The time is in the address, because Safari does not take one before it knows the film.
    film.src = filmUrl(project, language, filmSize()) + (brokeAt.current ? `#t=${brokeAt.current}` : "");
    // Refused or replaced by the next film: the controls are there, and a real failure is an error event.
    film.play().catch(() => {});
    setShown(language);
    setState("loading");
    // Only as far as needed: a film that can be seen completely does not move.
    frame.current?.scrollIntoView({ block: "nearest" });
  };
  const start = () => {
    // Safari gives the focus only to a film that can be seen.
    flushSync(() => play(shown));
    video.current?.focus({ preventScroll: true });
  };
  useImperativeHandle(ref, () => ({ start }));

  // A film that leaves the page must not go on loading.
  useEffect(() => {
    const film = video.current;
    return () => {
      clearTimeout(waiting.current);
      film?.removeAttribute("src");
      film?.load();
    };
  }, []);

  const stop = (reason: "ended" | "failed") => {
    const film = video.current;
    if (!film) return;
    clearTimeout(waiting.current);
    leaveFullScreen(film);
    const hasFocus = document.activeElement === film;
    flushSync(() => setState(reason));
    // Not when the visitor is already reading somewhere else.
    if (hasFocus) choices.current?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });
  };
  const fail = () => {
    brokeAt.current = video.current?.currentTime || brokeAt.current;
    stop("failed");
  };
  const onWaiting = () => {
    clearTimeout(waiting.current);
    waiting.current = window.setTimeout(fail, PATIENCE);
  };
  const onPlaying = () => {
    clearTimeout(waiting.current);
    // Also when the pictures came after all.
    setState("started");
  };
  const pause = () => video.current?.pause();

  return (
    <div className={className}>
      {/* Not `overflow-hidden`: that would be a scroller of its own, and the light opens with the scrolling of the page. */}
      <div ref={frame} className={cn("relative aspect-video w-full overflow-clip bg-obsidian sm:rounded-2xl", frameClassName)}>
        <div className={cn("absolute inset-0 transition-[opacity,visibility] duration-500", !isCovered && "invisible opacity-0")}>
          {children}
        </div>
        <video
          ref={video}
          controls={isRunning}
          playsInline
          preload="none"
          tabIndex={isRunning ? 0 : -1}
          aria-label={l(project.title)}
          onLoadedData={() => setState("started")}
          onWaiting={onWaiting}
          onPlaying={onPlaying}
          onPause={() => clearTimeout(waiting.current)}
          onEnded={() => stop("ended")}
          onError={fail}
          className={cn("absolute inset-0 size-full", (state === "idle" || state === "failed") && "invisible")}
        />
        {state === "idle" && <WatchLink project={project} onWatch={start} large />}
        {state === "ended" && (
          <div
            ref={choices}
            // Under the last words of the film, which stand on the side its language starts from.
            dir={getDirection(shown)}
            className="absolute inset-x-0 bottom-0 flex flex-wrap gap-2 ps-[7%] pe-2 pb-1 sm:gap-2.5 sm:pb-[2.5%]"
          >
            <FilmEnd project={project} onAgain={start} />
          </div>
        )}
        {state === "failed" && (
          <div ref={choices} role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-obsidian/90 px-5 text-center">
            <p className="text-lg text-ivory">{words.failed}</p>
            <Button onClick={start} variant="outline" className="min-h-11">
              {words.retry}
            </Button>
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-6 px-5 sm:mt-3 sm:px-0">
        <div role="group" aria-label={words.language} className="-ms-3 flex">
          {supportedLocales.map((language) => (
            <button
              key={language}
              type="button"
              lang={language}
              aria-pressed={language === shown}
              onClick={() => (language !== shown || !isRunning) && play(language)}
              className="min-h-11 cursor-pointer px-3 text-[15px] text-sand underline decoration-transparent decoration-2 underline-offset-[6px] transition-colors hover:text-ivory aria-pressed:text-ivory aria-pressed:decoration-champagne"
            >
              {localeNames[language].nativeName}
            </button>
          ))}
        </div>
        {youtube && (
          <TextLink href={youtube} onClick={pause}>
            {words.youtube}
          </TextLink>
        )}
        {extra}
      </div>
    </div>
  );
}
