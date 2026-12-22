import React from "react";

/**
 * The lamp behind the title of an inner page. The parent must be `relative`.
 * `fade` ends the light softly when nothing covers the lower edge.
 */
export function Beam({ fade = false }: { fade?: boolean }) {
  return (
    <div aria-hidden="true" className={fade ? "beam beam-fade" : "beam"}>
      <div>
        <div className="layer spill" />
        <div className="layer ray" />
        <div className="layer grain" />
      </div>
    </div>
  );
}
