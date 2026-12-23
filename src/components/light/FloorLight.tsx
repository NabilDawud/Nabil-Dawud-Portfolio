import React from "react";
import { dust } from "./motes";
import { Dust } from "./Dust";

const MOTES = dust(12, 5);

/** An empty stage with the light waiting on the floor. The parent must be `relative`. */
export function FloorLight() {
  return (
    <div aria-hidden="true" className="floor">
      <div>
        <div className="layer halo" />
        <div className="layer cone">
          <Dust motes={MOTES} place={({ x, y }) => ({ x: x * 1.24 - 0.62, y: 4 + y * 68 })} />
        </div>
        <div className="layer disc" />
        <div className="layer grain" />
      </div>
    </div>
  );
}
