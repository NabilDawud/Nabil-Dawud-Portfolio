import React from "react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/i18n";
import type { Localized } from "@/data/types";
import map from "./mishwar-map.json";

type Point = [number, number];

const stops = map.stops as unknown as Record<string, Point>;
const line = (points: Point[]) => "M" + points.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join(" L");
const route = (ids: string[]) => line(ids.map((id) => stops[id]));

const FROM = map.trip[0];
const TO = map.trip[map.trip.length - 1];

// The coast runs beside the coastal road; it is a drawing, not survey data.
const SHORE: Point[] = [[-20, 752], ...map.roads[1].stops.map((id) => stops[id]), [760, -60]];
const WAVES = [
  { distance: 26, opacity: 0.95 },
  { distance: 88, opacity: 0.7 },
  { distance: 118, opacity: 0.48 },
  { distance: 152, opacity: 0.3 },
];

interface TransitMapProps {
  /** Without internet a car stays where it was last seen, with the age of that position. */
  online: boolean;
  /** Lights the trip up. */
  booked: boolean;
  className?: string;
}

/** Rana's trip along the coast, between the open stops of Mishwar, drawn from their coordinates. */
export function TransitMap({ online, booked, className }: TransitMapProps) {
  const { t, l } = useLanguage();
  const demo = t.projects.bookingDemo;
  const name = "font-display text-[31px] font-semibold max-md:text-[39px]";
  const [carX, carY] = stops[map.car];

  return (
    <svg
      direction="ltr"
      viewBox="-30 0 850 760"
      role="img"
      aria-label={demo.mapAlt}
      className={cn("block h-auto w-full overflow-visible", className)}
    >
      {WAVES.map(({ distance, opacity }) => (
        <path
          key={distance}
          d={line(SHORE.map(([x, y]) => [x - distance * 0.78, y - distance * 0.62]))}
          fill="none"
          className="stroke-border-subtle"
          strokeWidth={2.5}
          strokeLinejoin="round"
          opacity={opacity}
        />
      ))}

      {map.roads.map((road) => (
        <path
          key={road.stops.join()}
          d={route(road.stops)}
          fill="none"
          className="stroke-champagne"
          strokeWidth={road.kind === "main" ? 6 : 3.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity={road.kind === "main" ? 0.8 : 0.5}
        />
      ))}
      {[false, true].map(
        (lit) =>
          (!lit || booked) && (
            <path
              key={String(lit)}
              pathLength={1}
              d={route(map.trip)}
              fill="none"
              className={lit ? "trip-booked stroke-teal" : "stroke-champagne-bright"}
              strokeWidth={17}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )
      )}

      {Object.entries(stops).map(([id, [x, y]]) => {
        const end = id === FROM || id === TO;
        return (
          <circle
            key={id}
            cx={x}
            cy={y}
            r={end ? 15 : 7}
            className={cn("fill-obsidian", end ? "stroke-ivory" : "stroke-champagne")}
            strokeWidth={end ? 6 : 3.5}
          />
        );
      })}

      {map.towns.map((town) => (
        <text
          key={town.stop}
          x={stops[town.stop][0] + 32}
          y={stops[town.stop][1] + 10}
          dy="0.36em"
          className={cn(name, "fill-sand")}
        >
          {l(town.name as Localized)}
        </text>
      ))}
      {[
        { stop: FROM, text: demo.rider },
        { stop: TO, text: demo.to },
      ].map(({ stop, text }) => (
        <text
          key={stop}
          x={stops[stop][0] - 34}
          y={stops[stop][1] - 8}
          textAnchor="end"
          className={cn(name, "fill-ivory")}
        >
          {text}
        </text>
      ))}

      {map.roadNames.map((road) => (
        <text
          key={road.key}
          transform={`translate(${road.x} ${road.y}) rotate(${road.angle})`}
          textAnchor={road.anchor as "start" | "middle"}
          className="fill-sand text-[25px] max-md:text-[31px]"
        >
          {demo.roads[road.key as keyof typeof demo.roads]}
        </text>
      ))}

      <circle className="ping stroke-teal" cx={carX} cy={carY} r={28} fill="none" strokeWidth={3.5} opacity={online ? 1 : 0} />
      <circle
        className={cn("transition-colors", online ? "fill-teal stroke-teal" : "fill-graphite-card stroke-edge")}
        cx={carX}
        cy={carY}
        r={14}
        strokeWidth={5}
      />
      <text x={carX + 50} y={carY} dy="0.36em" className={cn(name, "transition-colors", online ? "fill-teal" : "fill-sand")}>
        {online ? demo.carNow : demo.carBefore}
      </text>
    </svg>
  );
}
