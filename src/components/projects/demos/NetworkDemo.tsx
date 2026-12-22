"use client";

import React, { useState } from "react";
import type { Project } from "@/data/types";
import { useLanguage } from "@/i18n";
import { cn } from "@/lib/utils";
import { Container } from "../../ui/Container";
import { PhoneFrame } from "../art/PhoneFrame";
import { screenFor } from "../art/ProjectArt";
import { TransitMap } from "../art/TransitMap";

/** Switch the network off and see what still works. */
export function NetworkDemo({ project }: { project: Project }) {
  const { t, l, locale } = useLanguage();
  const demo = t.projects.networkDemo;
  const [online, setOnline] = useState(true);

  return (
    <>
      <section aria-labelledby="network-demo-heading" className="bg-graphite-card py-14 lg:py-[90px]">
        <Container className="grid grid-cols-1 items-center gap-x-12 lg:grid-cols-2">
          <div>
            <h2
              id="network-demo-heading"
              className="font-display text-[32px] font-bold leading-[1.2] tracking-[-0.02em] text-balance text-ivory lg:text-[46px] rtl:leading-[1.4] rtl:tracking-normal"
            >
              {demo.title}
            </h2>
            <div className="mt-[30px] flex items-center gap-4">
              <button
                type="button"
                role="switch"
                aria-checked={online}
                aria-label={demo.on}
                onClick={() => setOnline((value) => !value)}
                className={cn(
                  "relative h-11 w-[76px] cursor-pointer rounded-full transition-colors duration-300",
                  online ? "bg-teal" : "bg-edge"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-1 size-9 rounded-full bg-ivory transition-[inset-inline-start] duration-300",
                    online ? "start-9" : "start-1"
                  )}
                />
              </button>
              <span className="font-display text-xl font-semibold text-ivory">{online ? demo.on : demo.off}</span>
            </div>
          </div>

          <div className="max-lg:-mx-2.5 max-lg:mt-7 lg:row-span-2">
            <TransitMap mode="live" online={online} />
          </div>

          <div className="self-start">
            <div className="mt-7 rounded-2xl bg-graphite-elevated px-[22px] py-5">
              <p className="font-display text-lg font-semibold leading-[1.45] text-ivory">{demo.trip}</p>
              <p className="mt-1.5 flex flex-wrap gap-x-[22px] gap-y-1 leading-[1.6]">
                <span className="font-semibold text-champagne-bright">{demo.tripDetail}</span>
                <span className="text-sand">{demo.local}</span>
              </p>
              <p className="mt-3.5 flex items-center gap-3 border-t border-border-subtle pt-3.5 leading-[1.6]">
                <span
                  aria-hidden="true"
                  className={cn("size-3 shrink-0 rounded-full border-[3px]", online ? "border-teal bg-teal" : "border-edge")}
                />
                <span aria-live="polite" className={cn("transition-colors duration-300", online ? "text-ivory" : "text-sand")}>
                  {online ? demo.vehicleOn : demo.vehicleOff}
                </span>
              </p>
            </div>

            <div className="mt-9 grid grid-cols-1 gap-7 sm:grid-cols-2 sm:gap-9">
              <div>
                <h3 className="mb-1.5 font-semibold text-champagne-bright">{demo.always}</h3>
                <ul>
                  {demo.alwaysList.map((item) => (
                    <li key={item} className="py-2 leading-[1.55] text-ivory">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className={cn("mb-1.5 font-semibold transition-colors duration-300", online ? "text-teal" : "text-sand")}>
                  {demo.needs}
                </h3>
                <ul>
                  {demo.needsList.map((item) => (
                    <li
                      key={item}
                      className={cn("py-2 leading-[1.55] transition-colors duration-300", online ? "text-ivory" : "text-sand line-through")}
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {project.phone && (
        <section aria-labelledby="phone-screen-heading" className="pt-[68px] lg:pt-36">
          <Container className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[4fr_7fr] lg:gap-[88px]">
            <PhoneFrame
              src={screenFor(project.phone, locale).src}
              alt={l(project.phone.alt)}
              sizes="300px"
              className="mx-auto w-[286px] [aspect-ratio:286/552] lg:w-[316px]"
            />
            <div>
              <h2
                id="phone-screen-heading"
                className="font-display text-[30px] font-bold leading-[1.2] tracking-[-0.02em] text-balance text-ivory lg:text-[46px] rtl:leading-[1.4] rtl:tracking-normal"
              >
                {demo.phoneTitle}
              </h2>
              <p className="mt-[18px] max-w-[560px] text-lg leading-[1.7] text-ivory lg:text-[21px]">{demo.phoneText}</p>
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
