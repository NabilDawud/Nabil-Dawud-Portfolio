import React from "react";

/** The lamp behind the title of an inner page. The parent must be `relative`. */
export function Beam() {
  return (
    <div aria-hidden="true" className="beam">
      <div>
        <div className="layer spill" />
        <div className="layer ray" />
        <div className="layer grain" />
      </div>
    </div>
  );
}
