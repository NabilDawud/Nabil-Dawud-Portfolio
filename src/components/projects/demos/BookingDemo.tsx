"use client";

import React, { useReducer } from "react";
import { Armchair, Check, Clock, Server, Smartphone, Wifi, WifiOff, type LucideIcon } from "lucide-react";
import type { Project } from "@/data/types";
import { useLanguage } from "@/i18n";
import { cn } from "@/lib/utils";
import { Button } from "../../ui/Button";
import { Container } from "../../ui/Container";
import { PhoneFrame } from "../art/PhoneFrame";
import { screenFor } from "../art/ProjectArt";
import { TransitMap } from "../art/TransitMap";
import { START, applyAction, nextActions } from "./booking-machine";

const HEADING =
  "font-display text-[30px] font-bold leading-[1.2] tracking-[-0.02em] text-balance text-ivory lg:text-[46px] rtl:leading-[1.4] rtl:tracking-normal";

const ON_PHONE = {
  none: { icon: null, tone: "text-ivory" },
  waiting: { icon: Clock, tone: "text-champagne-bright" },
  confirmed: { icon: Check, tone: "text-teal" },
};

/** One end of the connection. */
function Side({ icon: Icon, name, className, children }: { icon: LucideIcon; name: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("bg-graphite-elevated px-5 pb-5 pt-4", className)}>
      <h3 className="flex items-center gap-2 text-[15px] font-medium text-sand">
        <Icon aria-hidden="true" className="size-[18px]" />
        {name}
      </h3>
      {children}
    </div>
  );
}

/** Book a seat while the internet is off, and watch the booking wait and send itself, once. */
export function BookingDemo({ project }: { project: Project }) {
  const { t, l, locale } = useLanguage();
  const demo = t.projects.bookingDemo;
  const [state, dispatch] = useReducer(applyAction, START);

  const { online, sent, last } = state;
  const { icon: PhoneIcon, tone } = ON_PHONE[state.phone];
  const lost = last === "answerLost";
  const SignalIcon = online ? Wifi : WifiOff;
  const rows = [
    { label: demo.rows.saved, value: state.saved },
    { label: demo.rows.sent, value: sent },
    { label: demo.rows.seats, value: state.seats },
  ];

  return (
    <>
      <section aria-labelledby="booking-demo-heading" className="bg-graphite-card py-14 lg:py-[90px]">
        <Container>
          <div className="grid grid-cols-1 items-center gap-x-12 gap-y-10 lg:grid-cols-[7fr_5fr] xl:gap-x-16">
            <div>
              <h2 id="booking-demo-heading" className={HEADING}>
                {demo.title}
              </h2>
              <p className="mt-4 text-lg leading-[1.6] text-sand">{demo.subtitle}</p>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_116px_minmax(0,1fr)]">
                <Side icon={Smartphone} name={demo.phoneName} className="rounded-[26px] border-2 border-edge">
                  <div className="mt-3 border-b border-border-subtle pb-3 leading-[1.5] text-ivory">
                    <ul className="relative space-y-1.5 ps-6 before:absolute before:bottom-3 before:start-[5px] before:top-3 before:border-s-2 before:border-champagne">
                      {[demo.from, demo.to].map((stop, i) => (
                        <li
                          key={stop}
                          className={cn(
                            "text-balance before:absolute before:start-0 before:mt-1.5 before:size-3 before:rounded-full before:border-2 before:border-champagne",
                            i === 0 ? "before:bg-graphite-elevated" : "flex items-baseline justify-between gap-3 before:bg-champagne"
                          )}
                        >
                          {stop}
                          {i > 0 && <span className="font-semibold text-champagne-bright">{demo.fare}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <p className={cn("mt-3 font-display text-xl font-semibold leading-[1.4] transition-colors duration-300", tone)}>
                    <span key={sent} className={cn("flex items-center gap-2", sent > 0 && !lost && "bump [--after:1.35s]")}>
                      {PhoneIcon && <PhoneIcon aria-hidden="true" className="size-5 shrink-0" />}
                      {demo.phone[state.phone]}
                    </span>
                  </p>
                  <p className="mt-0.5 leading-[1.5] text-sand">{demo.phoneDetail[state.phone]}</p>
                </Side>

                <div className="wire relative max-sm:h-[76px]">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute transition-colors duration-300 max-sm:inset-y-0 max-sm:left-1/2 max-sm:-translate-x-1/2 max-sm:border-l-[3px] sm:inset-x-0 sm:top-1/2 sm:-translate-y-1/2 sm:border-t-[3px]",
                      online ? "border-teal" : "border-dashed border-edge"
                    )}
                  />
                  {sent > 0 && (
                    <React.Fragment key={sent}>
                      <span aria-hidden="true" className="packet text-champagne-bright" />
                      <span aria-hidden="true" className={cn("packet text-teal", lost ? "packet-lost" : "packet-back")} />
                    </React.Fragment>
                  )}
                  <p
                    className={cn(
                      "absolute flex items-center gap-x-2 gap-y-1 text-[15px] leading-[1.3] transition-colors duration-300 max-sm:inset-y-0 max-sm:start-[calc(50%+18px)] sm:inset-x-1 sm:bottom-[calc(50%+14px)] sm:flex-col sm:text-center",
                      online ? "text-teal" : "text-sand"
                    )}
                  >
                    <SignalIcon aria-hidden="true" className="size-[18px] shrink-0" />
                    {lost ? demo.answerLost : online ? demo.connected : demo.cut}
                  </p>
                </div>

                <Side icon={Server} name={demo.serverName} className="rounded-xl border-2 border-transparent">
                  <dl className="mt-3 space-y-1.5">
                    {rows.map(({ label, value }) => (
                      <div key={label} className="flex items-baseline justify-between gap-3">
                        <dt className="text-[15px] text-sand">{label}</dt>
                        <dd
                          key={value}
                          className={cn("font-display text-xl font-semibold leading-[1.3] text-ivory", sent > 0 && "bump [--after:0.6s]")}
                        >
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p aria-hidden="true" className="mt-3 flex gap-2">
                    {Array.from({ length: START.seats }, (_, seat) => (
                      <Armchair
                        key={seat}
                        className={cn("size-6 transition-colors duration-300", seat < START.seats - state.seats ? "fill-teal/40 text-teal" : "text-champagne")}
                      />
                    ))}
                  </p>
                </Side>
              </div>

              <p aria-live="polite" className="mt-6 min-h-[116px] text-[17px] leading-[1.6] text-ivory sm:min-h-[84px] lg:text-[19px]">
                {demo.notes[last]}
              </p>
              <div className="mt-4 flex min-h-[50px] flex-wrap gap-3">
                {nextActions(state).map((action, i) => (
                  // The first button always holds the next step, so it keeps the focus from step to step.
                  <Button
                    key={i}
                    onClick={() => dispatch(action)}
                    variant={i === 0 ? "primary" : action === "restart" ? "ghost" : "outline"}
                    className="min-h-[50px] rounded-xl px-[22px] text-base"
                  >
                    {demo.actions[action]}
                  </Button>
                ))}
              </div>
            </div>

            <TransitMap online={online} booked={state.phone === "confirmed"} className="max-lg:mx-auto max-lg:max-w-[540px]" />
          </div>

          <div className="mt-12 grid grid-cols-1 gap-x-16 gap-y-9 border-t border-border-subtle pt-10 md:grid-cols-2 lg:mt-16 lg:pt-12">
            {[
              { title: demo.always, items: demo.alwaysList, tone: "text-champagne-bright" },
              { title: demo.needs, items: demo.needsList, tone: "text-teal" },
            ].map(({ title, items, tone }) => (
              <div key={title}>
                <h3 className={cn("mb-1.5 font-display text-xl font-semibold", tone)}>{title}</h3>
                <ul>
                  {items.map((item) => (
                    <li key={item} className="py-2 leading-[1.6] text-ivory lg:text-[17px]">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {project.phone && (
        <section aria-labelledby="phone-screen-heading" className="pt-[68px] lg:pt-36">
          <Container className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[4fr_7fr] lg:gap-[88px]">
            <PhoneFrame
              src={screenFor(project.phone, locale).src}
              alt={l(project.phone.alt)}
              sizes="316px"
              className="mx-auto w-[286px] lg:w-[316px]"
            />
            <div>
              <h2 id="phone-screen-heading" className={HEADING}>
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
