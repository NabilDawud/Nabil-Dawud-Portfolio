"use client";

import React from "react";
import { useLanguage } from "@/i18n";
import { formatSignalDate } from "@/lib/github/format";
import type { LanguageShare, ProjectSignals } from "@/lib/github/signals";
import { cn } from "@/lib/utils";

interface SignalChipsProps {
  signals: ProjectSignals | null | undefined;
  /** "full" for the case study header, "compact" for tiles. */
  variant?: "full" | "compact";
  /** Verification status, shown first when there is no live demo signal. */
  lead?: string;
  className?: string;
}

/**
 * Live facts read from GitHub and the demo URL. Renders nothing when no
 * signal is available, so a failed or rate-limited fetch never shows.
 */
export function SignalChips({ signals, variant = "full", lead, className }: SignalChipsProps) {
  const { t, locale } = useLanguage();
  const s = t.projects.signals;
  const lastCommit = signals?.repo ? formatSignalDate(signals.repo.pushedAt, locale) : null;
  const ciPassing = signals?.repo?.ci === "passing";
  const demoChecked = signals?.demo ? formatSignalDate(signals.demo.checkedAt, locale) : null;
  const comma = locale === "ar" ? "، " : ", ";
  const full = variant === "full";

  const facts = [
    lead && { key: "status", text: lead, live: false },
    demoChecked && { key: "demo", text: full ? `${s.demoOnline}${comma}${s.checked} ${demoChecked}` : s.demoOnline, live: true },
    ciPassing && { key: "ci", text: s.ciPassing, live: true },
    lastCommit && { key: "commit", text: `${s.lastCommit} ${lastCommit}`, live: false },
  ].filter((fact): fact is { key: string; text: string; live: boolean } => Boolean(fact));

  if (facts.length === 0) return null;

  return (
    <ul
      className={cn("flex flex-wrap gap-x-7 gap-y-1.5 text-[15px] leading-[1.6]", full ? "text-ivory" : "text-sand", className)}
      data-testid="project-signals"
      title={signals ? s.liveNote : undefined}
    >
      {facts.map(({ key, text, live }) => (
        <li key={key} className="flex items-center gap-2.5">
          <span aria-hidden="true" className={cn("size-2 rounded-full", live ? "bg-teal" : "bg-sand")} />
          {text}
        </li>
      ))}
    </ul>
  );
}

const LANGUAGE_COLORS = ["bg-champagne", "bg-teal", "bg-champagne-muted", "bg-teal-muted", "bg-sand/60"];

/** Stacked bar of repository language shares (GitHub, by bytes). */
export function LanguageBar({ languages }: { languages: LanguageShare[] | null | undefined }) {
  const { t } = useLanguage();
  if (!languages || languages.length === 0) return null;
  const s = t.projects.signals;

  return (
    <div className="mt-[30px]" data-testid="language-bar">
      <h3 className="mb-3 font-semibold text-sand">{s.languagesTitle}</h3>
      <div
        className="flex h-2.5 gap-0.5 overflow-hidden rounded-[5px]"
        role="img"
        aria-label={languages.map((l) => `${l.name} ${l.percent}%`).join(", ")}
      >
        {languages.map((lang, i) => (
          <span
            key={lang.name}
            className={LANGUAGE_COLORS[i % LANGUAGE_COLORS.length]}
            style={{ flex: `${lang.percent} 1 0` }}
          />
        ))}
      </div>
      <ul className="mt-3.5 flex flex-wrap gap-x-[22px] gap-y-1.5 text-[15px] text-sand" aria-hidden="true">
        {languages.map((lang, i) => (
          <li key={lang.name} className="flex items-center gap-2">
            <span className={cn("size-2.5 rounded-full", LANGUAGE_COLORS[i % LANGUAGE_COLORS.length])} />
            {lang.name} <span dir="ltr">{lang.percent}%</span>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-[15px] text-sand/80">{s.languagesNote}</p>
    </div>
  );
}
