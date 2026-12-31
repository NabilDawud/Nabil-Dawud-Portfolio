"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { X } from "lucide-react";
import type { FilmProject } from "@/data/types";
import { useLanguage } from "@/i18n";
import { screenFor } from "../projects/art/ProjectArt";
import { Picture } from "../ui/Picture";
import { TextLink } from "../ui/TextLink";
import { FilmPlayer, type FilmPlayerHandle } from "./FilmPlayer";
import { WatchLink } from "./WatchLink";
import { loops } from "./loops";

interface WatchFilmProps {
  project: FilmProject;
  /** The project's page, with the language and the way back. */
  href: string;
}

/** The film in a window over the page. It is there only while it is open. */
function FilmWindow({ project, href, player, onClose }: WatchFilmProps & { player: React.Ref<FilmPlayerHandle>; onClose: () => void }) {
  const { t, l, locale } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedBeside = useRef(false);
  const close = () => dialog.current?.close();

  useLayoutEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  useEffect(() => loops.hold(), []);

  return (
    <dialog
      ref={dialog}
      aria-label={l(project.title)}
      onClose={onClose}
      // Only a press that also began beside the film: not one that lets go of the time bar there.
      onPointerDown={(event) => {
        pressedBeside.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (pressedBeside.current && event.target === event.currentTarget) close();
      }}
      className="size-full max-h-none max-w-none overflow-y-auto bg-obsidian/97 text-ivory transition-opacity duration-300 open:flex starting:opacity-0"
    >
      <div className="m-auto w-[min(100vw,calc((100dvh-7.5rem)*16/9))] py-2 sm:w-[min(calc(100vw-4rem),1280px,calc((100dvh-7.5rem)*16/9))]">
        <div className="flex items-center justify-between gap-4 px-5 sm:px-0">
          <p className="font-display text-xl font-bold">{l(project.title)}</p>
          <button
            type="button"
            onClick={close}
            aria-label={t.projects.film.close}
            className="-me-2.5 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center text-ivory transition-colors hover:text-champagne-bright"
          >
            <X aria-hidden="true" className="size-6" strokeWidth={1.75} />
          </button>
        </div>
        <FilmPlayer
          ref={player}
          project={project}
          extra={
            <TextLink href={href} onClick={close} className="sm:ms-auto">
              {t.projects.readCase}
            </TextLink>
          }
        >
          <Picture src={screenFor(project.cover, locale).src} alt="" fill sizes="(min-width: 1280px) 1280px, 100vw" className="object-cover" />
        </FilmPlayer>
      </div>
    </dialog>
  );
}

/** The watch button of a card, above the link that covers the card, and the window it opens. */
export function WatchFilm({ project, href }: WatchFilmProps) {
  const [isOpen, setIsOpen] = useState(false);
  const player = useRef<FilmPlayerHandle>(null);

  const watch = () => {
    // The window has to exist while this press is being handled, or the browser refuses the sound.
    flushSync(() => setIsOpen(true));
    player.current?.start();
  };

  return (
    <>
      <WatchLink project={project} onWatch={watch} className="relative z-2" />
      {isOpen && <FilmWindow project={project} href={href} player={player} onClose={() => setIsOpen(false)} />}
    </>
  );
}
