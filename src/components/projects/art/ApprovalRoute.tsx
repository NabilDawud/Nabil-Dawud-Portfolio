import React from "react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/i18n";

/** Two drawings of the same route: wide for large screens, compact for phones. */
const LAYOUTS = {
  wide: {
    width: 679,
    height: 344,
    nodes: [[40, 276], [146, 180], [252, 84]],
    stamp: { x: 552, y: 216, r: 98 },
    gap: { en: 108, ar: 130 },
    node: 11,
    text: 28,
    stroke: 4,
    size: [25, 17],
    rule: 32,
    seal: { ring: 6, inner: 2, tick: 8, gap: 14, title: { en: 29, ar: 21.5 }, number: 12.5 },
  },
  compact: {
    width: 350,
    height: 300,
    nodes: [[26, 250], [58, 154], [90, 58]],
    stamp: { x: 276, y: 226, r: 58 },
    gap: { en: 76, ar: 88 },
    node: 8,
    text: 20,
    stroke: 3,
    size: [18, 14.5],
    rule: 28,
    seal: { ring: 4, inner: 1.5, tick: 5, gap: 10, title: { en: 17, ar: 13 }, number: 8 },
  },
} as const;

interface ApprovalRouteProps {
  mode: "night" | "day";
  layout: keyof typeof LAYOUTS;
  className?: string;
}

/** An issue moves from a student to the department head, then to the dean, who approves it. */
export function ApprovalRoute({ mode, layout, className }: ApprovalRouteProps) {
  const { t, locale, isRTL } = useLanguage();
  const texts = t.projects.approvals;
  const { width, height, nodes, stamp, gap, node, text, stroke, size, rule, seal } = LAYOUTS[layout];
  const night = mode === "night";
  const flip = (x: number) => (isRTL ? width - x : x);
  const [start, ...rest] = nodes;
  const top = nodes[2];
  const path = `M${flip(start[0])} ${start[1]}` + rest.map(([x, y]) => `V${y}H${flip(x)}`).join("");
  const line = night ? "stroke-metal" : "stroke-ink";
  const accent = night ? "stroke-metal" : "stroke-stamp";
  const accentFill = night ? "fill-metal" : "fill-stamp";
  const rules = Array.from({ length: 40 }, (_, i) => (i - 12) * rule + (layout === "wide" ? 34 : 28));
  const r = stamp.r;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      direction={isRTL ? "rtl" : "ltr"}
      className={cn("absolute inset-0 h-full w-full overflow-visible", className)}
      {...(night ? { "aria-hidden": true } : { role: "img", "aria-label": texts.alt })}
    >
      {rules.map((y) => (
        <path
          key={y}
          d={`M-600 ${y}H${width + 600}`}
          className={night ? "stroke-edge" : "stroke-paper-line"}
          strokeWidth={1}
          opacity={night ? 0.28 : 0.5}
        />
      ))}
      <path d={path} fill="none" className={line} strokeWidth={stroke} strokeLinejoin="round" />
      <path
        className={cn(line, !night && "trip")}
        pathLength={1}
        d={`M${flip(top[0] + gap[locale])} ${top[1]}H${flip(stamp.x)}V${stamp.y - r - seal.gap}`}
        fill="none"
        strokeWidth={stroke}
        strokeLinejoin="round"
      />
      {nodes.map(([x, y], i) => (
        <g key={y}>
          <circle
            cx={flip(x)}
            cy={y}
            r={node}
            className={cn(night ? "fill-obsidian" : "fill-paper", line)}
            strokeWidth={stroke}
          />
          <text
            x={flip(x + text)}
            y={y}
            dy="0.34em"
            fontSize={size[0]}
            className={cn("font-display font-semibold", night ? "fill-lampwall" : "fill-ink")}
          >
            {texts.steps[i].who}
          </text>
          <text
            x={flip(x + text)}
            y={y + size[0] * 0.34 + size[1] * 1.5}
            fontSize={size[1]}
            className={night ? "fill-sand" : "fill-ink-soft"}
          >
            {texts.steps[i].does}
          </text>
        </g>
      ))}
      <g transform={`translate(${flip(stamp.x)} ${stamp.y}) rotate(${isRTL ? 12 : -12})`} fill="none" className={accent}>
        <circle r={r} strokeWidth={seal.ring} />
        <circle r={Math.round(r * 0.86)} strokeWidth={seal.inner} />
        <path
          d={`M${-r * 0.2} ${-r * 0.42}l${r * 0.14} ${r * 0.14} ${r * 0.28} ${-r * 0.3}`}
          strokeWidth={seal.tick}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          textAnchor="middle"
          y={r * 0.2}
          stroke="none"
          fontSize={seal.title[locale]}
          className={cn("font-display font-bold", accentFill)}
        >
          {texts.approved}
        </text>
        <text textAnchor="middle" y={r * 0.5} stroke="none" direction="ltr" fontSize={seal.number} className={accentFill}>
          ISSUE-2026-00042
        </text>
      </g>
    </svg>
  );
}
