"use client";

import React, { useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";
import { useLanguage } from "@/i18n";
import { cn } from "@/lib/utils";
import { loops } from "./loops";

/**
 * Stops the loops on every card, and starts them again. light.css shows it
 * while the loop of its own card plays, or could play.
 */
export function LoopButton({ className }: { className?: string }) {
  const { t } = useLanguage();
  const isStopped = useSyncExternalStore(loops.subscribe, loops.stopped, () => false);
  const Icon = isStopped ? Play : Pause;

  return (
    <button
      type="button"
      onClick={() => loops.toggle()}
      data-stopped={isStopped || undefined}
      aria-label={isStopped ? t.projects.film.playLoops : t.projects.film.stopLoops}
      className={cn("loop-button group grid size-11 cursor-pointer place-items-center rounded-full", className)}
    >
      <span className="grid size-9 place-items-center rounded-full border border-edge bg-obsidian/75 text-ivory transition-colors group-hover:border-champagne group-hover:text-champagne-bright">
        <Icon aria-hidden="true" className="size-4" fill="currentColor" strokeWidth={0} />
      </span>
    </button>
  );
}
