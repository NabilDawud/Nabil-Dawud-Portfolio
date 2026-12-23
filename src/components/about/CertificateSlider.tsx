"use client";

import React, { useEffect, useRef } from "react";
import { Picture } from "@/components/ui/Picture";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CertificatePart } from "@/data/types";
import { useLanguage } from "@/i18n";
import { cn, fill } from "@/lib/utils";

interface CertificateSliderProps {
  label: string;
  parts: CertificatePart[];
  index: number;
  onIndexChange: (index: number) => void;
}

/** The certificates of a group: swipe, scroll or use the arrows. */
export function CertificateSlider({ label, parts, index, onIndexChange }: CertificateSliderProps) {
  const { l, t, isRTL } = useLanguage();
  const strip = useRef<HTMLUListElement>(null);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(settle.current), []);

  const go = (to: number) => {
    if (to < 0 || to >= parts.length) return;
    onIndexChange(to);
    strip.current?.scrollTo({ left: to * strip.current.clientWidth * (isRTL ? -1 : 1) });
  };

  // Follow a swipe once it stops, so the text doesn't flicker on the way.
  const handleScroll = () => {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const el = strip.current;
      if (el) onIndexChange(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
    }, 120);
  };

  const current = parts[index];
  const facts = [current.hours && `${current.hours} ${isRTL ? "ساعة" : "Hours"}`, current.dateRange && l(current.dateRange)]
    .filter(Boolean)
    .join(isRTL ? "، " : ", ");
  const Back = isRTL ? ChevronRight : ChevronLeft;
  const Forward = isRTL ? ChevronLeft : ChevronRight;

  const arrow = (to: number, text: string, Icon: typeof Back) => {
    const off = to < 0 || to >= parts.length;
    return (
      <button
        type="button"
        onClick={() => go(to)}
        aria-label={`${text}: ${label}`}
        aria-disabled={off}
        className={cn(
          "flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-edge bg-obsidian/60 text-ivory transition-colors hover:border-champagne hover:text-champagne-bright",
          off && "pointer-events-none opacity-35"
        )}
      >
        <Icon aria-hidden="true" className="h-5 w-5" />
      </button>
    );
  };

  return (
    <div className="mb-6">
      <ul
        ref={strip}
        onScroll={handleScroll}
        aria-label={label}
        tabIndex={0}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth rounded-[14px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {parts.map((part) => (
          <li key={part.image} className="w-full shrink-0 snap-start snap-always">
            <Picture
              src={part.image}
              alt={l(part.title)}
              width={1100}
              height={786}
              sizes="(min-width: 768px) 520px, 90vw"
              className="aspect-[7/5] w-full object-cover object-top"
            />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-col-reverse gap-3 border-b border-border-subtle pb-5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div aria-live="polite" className="min-h-[78px]">
          <p className="font-semibold leading-[1.5] text-ivory">{l(current.title)}</p>
          {facts && <p className="text-[15px] leading-[1.6] text-sand">{facts}</p>}
        </div>
        <div className="flex shrink-0 items-center justify-between gap-2">
          {arrow(index - 1, t.about.prevCertificate, Back)}
          <span className="min-w-[52px] text-center text-[15px] tabular-nums text-sand">
            {fill(t.about.certificateNumber, { number: index + 1, count: parts.length })}
          </span>
          {arrow(index + 1, t.about.nextCertificate, Forward)}
        </div>
      </div>
    </div>
  );
}
