"use client";

import React from "react";
import { Picture } from "@/components/ui/Picture";
import type { Project } from "@/data/types";
import { useLanguage } from "@/i18n";
import { cn } from "@/lib/utils";
import { PhoneFrame } from "./art/PhoneFrame";
import { screenFor } from "./art/ProjectArt";

/** The wide screen with the phone in front of it, in full colour. */
export function Screens({ project, className }: { project: Project; className?: string }) {
  const { l, locale } = useLanguage();
  const { cover, phone } = project;
  if (!cover || !phone) return null;

  return (
    <div className={cn("relative h-[clamp(420px,125vw,560px)] lg:h-[min(650px,51vw)]", className)}>
      <div className="absolute start-0 top-0 h-[78%] w-[88%] overflow-hidden rounded-[14px] lg:end-0 lg:start-auto lg:h-[92%] lg:rounded-2xl">
        <Picture
          src={screenFor(cover, locale).src}
          alt={l(cover.alt)}
          fill
          sizes="(min-width: 1024px) 590px, 88vw"
          className="object-cover object-top"
        />
      </div>
      <PhoneFrame
        src={screenFor(phone, locale).src}
        alt={l(phone.alt)}
        sizes="240px"
        className="absolute bottom-0 end-0 h-[73%] w-auto lg:end-auto lg:start-0 lg:h-[75%] [aspect-ratio:238/486]"
      />
    </div>
  );
}
