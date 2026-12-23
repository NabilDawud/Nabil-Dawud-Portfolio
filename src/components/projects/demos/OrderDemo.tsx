"use client";

import React, { useReducer } from "react";
import { Picture } from "@/components/ui/Picture";
import { useLanguage } from "@/i18n";
import { cn } from "@/lib/utils";
import { Button } from "../../ui/Button";
import {
  ORDER_PATH,
  SHELF_SIZE,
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

/** Run one order through the shop and watch the shelf. */
export function OrderDemo() {
  const { t } = useLanguage();
  const demo = t.projects.orderDemo;
  const [state, dispatch] = useReducer(reduce, START);

  const actions = nextActions(state);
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
      className="rounded-[18px] bg-graphite-elevated px-5 py-7 lg:rounded-3xl lg:px-12 lg:py-11"
    >
      <div className="mb-7 flex flex-wrap items-baseline gap-x-7 gap-y-1.5 lg:mb-10">
        <h2
          id="order-demo-heading"
          className="font-display text-[26px] font-bold leading-[1.3] text-balance text-ivory lg:text-[34px]"
        >
          {demo.title}
        </h2>
        <p className="text-[17px] text-sand">{demo.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[5fr_8fr] lg:gap-[60px]">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <p className="font-display text-[19px] font-semibold text-ivory">{demo.item}</p>
            <p className="text-lg font-semibold text-champagne-bright">{demo.price}</p>
          </div>
          <div aria-hidden="true" className="mt-3.5 grid grid-cols-5 gap-2">
            {Array.from({ length: SHELF_SIZE }, (_, i) => (
              <Picture
                key={i}
                src="/assets/images/baklava.webp"
                alt=""
                width={240}
                height={240}
                sizes="(min-width: 1024px) 76px, 18vw"
                className={cn(
                  "aspect-square w-full rounded-lg object-cover transition-opacity duration-300",
                  i < state.shelf ? "opacity-100" : "opacity-15"
                )}
              />
            ))}
          </div>
          <div aria-hidden="true" className="mt-2 h-[5px] rounded-[3px] bg-champagne" />
          <p className="mt-3.5 flex justify-between text-base text-sand">
            {demo.shelf} <span className="font-semibold text-ivory">{state.shelf}</span>
          </p>
        </div>

        <div>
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
            {actions.map((action, i) => (
              <Button
                key={action}
                onClick={() => dispatch(action)}
                variant={i === 0 ? "primary" : "outline"}
                className="min-h-[50px] rounded-xl px-[22px] text-base"
              >
                {demo.actions[action]}
              </Button>
            ))}
            {state.order !== null && (
              <Button
                onClick={() => dispatch("restart")}
                variant={actions.length === 0 ? "primary" : "ghost"}
                className="min-h-[50px] rounded-xl px-[22px] text-base"
              >
                {demo.restart}
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
