import React from "react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/i18n";
import type { Localized } from "@/data/types";
import map from "./mishwar-map.json";

type Point = [number, number];

const stops = map.stops as unknown as Record<string, Point>;
const line = (points: Point[]) => "M" + points.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join(" L");
const route = (ids: string[]) => line(ids.map((id) => stops[id]));

// The coast runs beside the coastal road; it is a drawing, not survey data.
const SHORE: Point[] = [[-120, 820], ...map.roads[1].stops.map((id) => stops[id]), [560, -60]];
const shifted = (distance: number): Point[] => SHORE.map(([x, y]) => [x - distance * 0.78, y - distance * 0.62]);
const COAST = shifted(26);
const SEA: Point[] = [[-900, 1500], [-160, 900], ...COAST, [620, -160], [620, -900], [-900, -900]];
const WAVES = [
  { distance: 26, opacity: 0.95 },
  { distance: 88, opacity: 0.7 },
  { distance: 118, opacity: 0.48 },
  { distance: 152, opacity: 0.3 },
];

/** Position and angle of a name written along a road. */
function along({ from, to, at, off }: { from: string; to: string; at: number; off: number }) {
  const [x1, y1] = stops[from];
  const [x2, y2] = stops[to];
  const length = Math.hypot(x2 - x1, y2 - y1);
  const x = x1 + (x2 - x1) * at + ((y2 - y1) / length) * off;
  const y = y1 + (y2 - y1) * at - ((x2 - x1) / length) * off;
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return `translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${angle.toFixed(1)})`;
}

interface TransitMapProps {
  /** "night" and "day" are the two halves of a tile; "live" is the demo. */
  mode: "night" | "day" | "live";
  /** Live vehicles, only visible with a network. */
  online?: boolean;
  className?: string;
}

/** Mishwar's 29 stops on the two roads of Gaza, drawn from their coordinates. */
export function TransitMap({ mode, online = true, className }: TransitMapProps) {
  const { t, l } = useLanguage();
  const demo = t.projects.networkDemo;
  const night = mode === "night";
  const live = mode === "live";
  const trip = map.trip;
  const label = live ? "text-[27px] max-md:text-[37px]" : "text-[33px] narrow:text-[37px]";
  const vehicles = night ? [] : map.vehicles;

  return (
    <svg
      direction="ltr"
      viewBox={live ? "-30 -16 830 780" : "-60 -30 890 800"}
      className={cn("block w-full overflow-visible", live ? "h-auto" : "h-full", `art-${mode}`, className)}
      {...(night ? { "aria-hidden": true } : { role: "img", "aria-label": demo.mapAlt })}
    >
      {mode === "day" && (
        <>
          <path d={`${line(SEA)}Z`} className="fill-sea" />
          <path d={line([[-160, 900], ...COAST, [620, -160]])} fill="none" stroke="var(--wave)" strokeWidth={3} strokeLinejoin="round" />
        </>
      )}
      {WAVES.map(({ distance, opacity }) => (
        <path
          key={distance}
          d={line(shifted(distance))}
          fill="none"
          stroke="var(--wave)"
          strokeWidth={2.5}
          strokeLinejoin="round"
          opacity={opacity}
        />
      ))}

      {map.roads.map((road) => (
        <path
          key={road.stops[0]}
          d={route(road.stops)}
          fill="none"
          stroke="var(--road)"
          strokeWidth={road.kind === "main" ? 6 : 3.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity={mode === "day" ? 1 : road.kind === "main" ? 0.8 : 0.65}
        />
      ))}
      <path
        className={mode === "day" ? "trip" : undefined}
        pathLength={1}
        d={route(trip)}
        fill="none"
        stroke="var(--road-hi)"
        strokeWidth={night ? 9 : 17}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {Object.entries(stops).map(([id, [x, y]]) => {
        const end = id === trip[0] || id === trip[trip.length - 1];
        return (
          <circle
            key={id}
            cx={x}
            cy={y}
            r={end ? 15 : 7}
            fill="var(--stop)"
            stroke={end ? "var(--ink)" : "var(--road)"}
            strokeWidth={end ? 6 : 3.5}
          />
        );
      })}

      {map.towns.map(({ stop, name }) => {
        const [x, y] = stops[stop];
        const above = stop === "north_beit_hanoun";
        return (
          <text
            key={stop}
            x={above ? x - 72 : x + 32}
            y={above ? y - 26 : y + 10}
            dy={above ? undefined : "0.36em"}
            fill="var(--ink)"
            className={cn("font-display font-semibold", label)}
          >
            {l(name as Localized)}
          </text>
        );
      })}

      {map.roadNames.map((road) => (
        <text
          key={road.key}
          transform={along(road)}
          textAnchor="middle"
          fill="var(--note)"
          className={live ? "text-[22px] max-md:text-[30px]" : "text-[26px] narrow:text-[30px]"}
        >
          {demo.roads[road.key as keyof typeof demo.roads]}
        </text>
      ))}

      {vehicles.map((id) => {
        const [x, y] = stops[id];
        const on = mode === "day" || online;
        return (
          <g key={id}>
            <circle
              className={cn("ping", mode === "day" ? "stroke-sea-deep" : "stroke-teal")}
              cx={x}
              cy={y}
              r={28}
              fill="none"
              strokeWidth={3.5}
              opacity={on ? 1 : 0}
            />
            <circle
              className={cn(
                "transition-colors",
                mode === "day" ? "fill-sea-deep stroke-paper-light" : on ? "fill-teal stroke-teal" : "fill-graphite-card stroke-edge"
              )}
              cx={x}
              cy={y}
              r={14}
              strokeWidth={5}
            />
          </g>
        );
      })}
    </svg>
  );
}
