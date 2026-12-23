import React from "react";
import type { Mote } from "./motes";

interface DustProps {
  motes: Mote[];
  /** Turns 0..1 into the --mx and --my of light.css. */
  place?: (mote: Mote) => { x: number; y: number };
}

export function Dust({ motes, place = ({ x, y }) => ({ x: 0.34 + x * 0.7, y }) }: DustProps) {
  return motes.map((mote) => {
    const { x, y } = place(mote);
    return (
      <i
        key={`${mote.x}-${mote.y}`}
        className="mote"
        style={
          {
            "--mx": x.toFixed(3),
            "--my": y.toFixed(3),
            width: mote.size,
            height: mote.size,
            opacity: mote.opacity,
            animationDuration: `${mote.seconds}s`,
            animationDelay: `${mote.delay}s`,
          } as React.CSSProperties
        }
      />
    );
  });
}
