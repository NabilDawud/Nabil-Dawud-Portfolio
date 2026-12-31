"use client";

import React, { useReducer } from "react";
import { Picture } from "@/components/ui/Picture";
import { useLanguage } from "@/i18n";
import { cn } from "@/lib/utils";
import { Button } from "../../ui/Button";
import {
  ORDER_PATH,
  START,
  applyAction,
  nextActions,
  type OrderAction,
  type OrderState,
} from "./order-machine";

const GOOD = new Set(["Paid", "Completed", "Refunded", "Restored"]);
const STOPPED = new Set(["Cancelled", "Rejected", "Returned", "ProofRejected", "NotRestockable"]);

function tone(value: string | null): string {
  if (!value || value === "RNone") return "text-sand";
  if (GOOD.has(value)) return "text-teal";
  return STOPPED.has(value) ? "text-ivory" : "text-champagne-bright";
}

const reduce = (state: OrderState, action: OrderAction | "restart") =>
  action === "restart" ? START : applyAction(state, action);

/** Sell the last bag, and watch the shelf and the other customer's cart. */
export function OrderDemo() {
  const { t } = useLanguage();
  const demo = t.projects.orderDemo;
  const [state, dispatch] = useReducer(reduce, START);

  const onShelf = state.shelf > 0;
  const steps = [
    ...nextActions(state).map((action) => ({ action, label: demo.actions[action] })),
    ...(state.order === null ? [] : [{ action: "restart" as const, label: demo.restart }]),
  ];
  const onPath = state.order !== null && ORDER_PATH.includes(state.order);
  const track = state.order === "Completed" ? "border-teal" : onPath ? "border-champagne-bright" : "border-edge";
  const fill = state.order === "Completed" ? "bg-teal" : onPath ? "bg-champagne-bright" : "bg-edge";
  const rows = [
    { label: demo.rows.order, value: state.order, empty: demo.notPlaced },
    { label: demo.rows.payment, value: state.payment, empty: "—" },
    { label: demo.rows.stock, value: state.stock, empty: "—" },
    { label: demo.rows.refund, value: state.refund, empty: "—" },
  ];

  return (
    <section
      aria-labelledby="order-demo-heading"
      className="grid grid-cols-1 gap-x-[60px] gap-y-7 rounded-[18px] bg-graphite-elevated px-5 py-7 lg:grid-cols-[5fr_8fr] lg:grid-rows-[auto_1fr] lg:rounded-3xl lg:p-11"
    >
      <div className="lg:col-start-2">
        <h2
          id="order-demo-heading"
          className="font-display text-[26px] font-bold leading-[1.3] text-balance text-ivory lg:text-[34px]"
        >
          {demo.title}
        </h2>
        <p className="mt-1.5 text-[17px] leading-[1.6] text-sand">{demo.subtitle}</p>
      </div>

      <div className="grid grid-cols-[2fr_3fr] items-center gap-x-5 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:block">
        <div aria-hidden="true">
          <div className="overflow-hidden rounded-xl">
            <Picture
              src="/assets/images/star-bag.webp"
              alt=""
              width={900}
              height={900}
              sizes="(min-width: 1024px) 380px, 36vw"
              className={cn(
                "aspect-square w-full object-cover transition-opacity duration-500",
                onShelf ? "opacity-100" : "opacity-15"
              )}
            />
          </div>
          <div className="mt-2 h-[5px] rounded-[3px] bg-champagne" />
        </div>
        <div className="lg:mt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <p className="font-display text-[19px] font-semibold text-ivory lg:text-[21px]">{demo.item}</p>
            <p className="text-lg font-semibold text-champagne-bright">{demo.price}</p>
          </div>
          <p className="mt-1 leading-[1.5] text-sand max-sm:hidden">{demo.detail}</p>
          <dl className="mt-3 space-y-2 border-t border-border-subtle pt-3">
            {[
              { label: demo.shelf, value: String(state.shelf) },
              { label: demo.otherCart, value: onShelf ? demo.available : demo.gone },
            ].map(({ label, value }) => (
              <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <dt className="text-[15px] text-sand">{label}</dt>
                <dd className={cn("font-semibold leading-[1.4] transition-colors duration-300", onShelf ? "text-ivory" : "text-champagne-bright")}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="lg:col-start-2">
        <ol aria-hidden="true" className="grid grid-cols-5">
          {ORDER_PATH.map((step, i) => (
            <li key={step}>
              <span className="relative block h-[18px]">
                {i < ORDER_PATH.length - 1 && (
                  <span
                    className={cn(
                      "absolute end-1 start-[22px] top-[7px] border-t-4 transition-colors duration-300",
                      i < state.reached ? track : "border-edge/50"
                    )}
                  />
                )}
                <span
                  className={cn(
                    "absolute start-0 top-0 size-[18px] rounded-full border-[3px] transition-colors duration-300",
                    i <= state.reached ? cn(track, fill) : "border-edge/50"
                  )}
                />
              </span>
              <span
                className={cn(
                  "mt-3 block pe-3.5 text-[15px] leading-[1.4] max-md:hidden",
                  onPath && i === state.reached ? "text-ivory" : "text-sand"
                )}
              >
                {demo.states[step]}
              </span>
            </li>
          ))}
        </ol>

        <dl className="mt-6 grid grid-cols-1 md:grid-cols-4 md:gap-6 lg:mt-8">
          {rows.map(({ label, value, empty }) => (
            <div
              key={label}
              className="flex justify-between gap-4 border-border-subtle py-3 max-md:border-t md:block md:py-0"
            >
              <dt className="text-[15px] text-sand">{label}</dt>
              <dd className={cn("font-semibold leading-[1.4] transition-colors duration-300 md:mt-1.5 md:text-lg", tone(value))}>
                {value ? demo.states[value] : empty}
              </dd>
            </div>
          ))}
        </dl>

        <p
          aria-live="polite"
          className="mt-5 min-h-[84px] text-[17px] leading-[1.6] text-ivory lg:mt-[30px] lg:min-h-[62px] lg:text-[19px]"
        >
          {demo.notes[state.last]}
        </p>
        <div className="mt-5 flex min-h-[50px] flex-wrap gap-3">
          {steps.map(({ action, label }, i) => (
            // The first button always holds the next step, so it keeps the focus from step to step.
            <Button
              key={i}
              onClick={() => dispatch(action)}
              variant={i === 0 ? "primary" : action === "restart" ? "ghost" : "outline"}
              className="min-h-[50px] rounded-xl px-[22px] text-base"
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
    </section>
  );
}
