"use client";

import React from "react";
import { Activity, CircleCheck, GitCommitHorizontal } from "lucide-react";
import { useLanguage } from "@/i18n";
import { formatSignalDate } from "@/lib/github/format";
import type { LanguageShare, ProjectSignals } from "@/lib/github/signals";
import { cn } from "@/lib/utils";

interface SignalChipsProps {
  signals: ProjectSignals | null | undefined;
  /** "full" for the case study header, "compact" for directory cards. */
  variant?: "full" | "compact";
  className?: string;
}

/**
 * Live facts read from GitHub and the demo URL. Renders nothing when no
 * signal is available, so a failed or rate-limited fetch never shows.
 */
export function SignalChips({ signals, variant = "full", className }: SignalChipsProps) {
  const { t, locale } = useLanguage();
  const s = t.projects.signals;
  const lastCommit = signals?.repo ? formatSignalDate(signals.repo.pushedAt, locale) : null;
  const ciPassing = signals?.repo?.ci === "passing";
  const demoChecked = signals?.demo ? formatSignalDate(signals.demo.checkedAt, locale) : null;

  if (!lastCommit && !ciPassing && !demoChecked) return null;

  if (variant === "compact") {
    return (
      <p
        className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-sand/70", className)}
        data-testid="project-signals"
      >
        {demoChecked && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-teal motion-safe:animate-pulse" aria-hidden="true" />
            {s.demoOnline}
          </span>
        )}
        {ciPassing && (
          <span className="inline-flex items-center gap-1 text-teal/90">
            <CircleCheck className="w-3 h-3" aria-hidden="true" />
            {s.ciPassing}
          </span>
        )}
        {lastCommit && (
          <span className="inline-flex items-center gap-1">
            <GitCommitHorizontal className="w-3 h-3" aria-hidden="true" />
            {s.lastCommit} {lastCommit}
          </span>
        )}
      </p>
    );
  }

  const chip =
    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border bg-graphite/40";

  return (
    <div className={cn("space-y-2", className)} data-testid="project-signals">
      <ul className="flex flex-wrap items-center gap-2" aria-label={s.liveNote}>
        {demoChecked && (
          <li className={cn(chip, "border-teal/25 text-teal")}>
            <span className="relative flex w-2 h-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full rounded-full bg-teal/60 motion-safe:animate-ping" />
              <span className="relative inline-flex w-2 h-2 rounded-full bg-teal" />
            </span>
            <span>{s.demoOnline}</span>
            <span className="text-sand/60">
              · {s.checked} {demoChecked}
            </span>
          </li>
        )}
        {ciPassing && (
          <li className={cn(chip, "border-teal/25 text-teal")}>
            <CircleCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{s.ciPassing}</span>
          </li>
        )}
        {lastCommit && (
          <li className={cn(chip, "border-border-subtle/70 text-sand")}>
            <GitCommitHorizontal className="w-3.5 h-3.5 text-champagne" aria-hidden="true" />
            <span>
              {s.lastCommit} <span className="text-ivory">{lastCommit}</span>
            </span>
          </li>
        )}
      </ul>
      <p className="flex items-center gap-1.5 text-[11px] text-sand/50">
        <Activity className="w-3 h-3" aria-hidden="true" />
        {s.liveNote}
      </p>
    </div>
  );
}

const LANGUAGE_COLORS = ["bg-champagne", "bg-teal", "bg-champagne-muted", "bg-teal-muted", "bg-sand/60"];

/** Stacked bar of repository language shares (GitHub, by bytes). */
export function LanguageBar({ languages }: { languages: LanguageShare[] | null | undefined }) {
  const { t } = useLanguage();
  if (!languages || languages.length === 0) return null;
  const s = t.projects.signals;

  return (
    <div className="space-y-3 pt-2" data-testid="language-bar">
      <div className="flex items-baseline justify-between gap-4 flex-wrap">
        <h3 className="text-xs font-mono uppercase tracking-wider text-sand/70">{s.languagesTitle}</h3>
        <p className="text-[11px] text-sand/50">{s.languagesNote}</p>
      </div>
      <div
        className="flex h-2 w-full overflow-hidden rounded-full bg-graphite-elevated"
        dir="ltr"
        role="img"
        aria-label={languages.map((l) => `${l.name} ${l.percent}%`).join(", ")}
      >
        {languages.map((lang, i) => (
          <span
            key={lang.name}
            className={cn("h-full", LANGUAGE_COLORS[i % LANGUAGE_COLORS.length])}
            style={{ width: `${lang.percent}%` }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5" dir="ltr" aria-hidden="true">
        {languages.map((lang, i) => (
          <li key={lang.name} className="inline-flex items-center gap-1.5 text-xs font-mono text-sand">
            <span className={cn("w-2 h-2 rounded-full", LANGUAGE_COLORS[i % LANGUAGE_COLORS.length])} />
            {lang.name}
            <span className="text-sand/50">{lang.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
